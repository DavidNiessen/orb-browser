// Copyright 2026 Orb contributors
// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

#include <memory>
#include <utility>

#include "base/functional/bind.h"
#include "base/memory/raw_ptr.h"
#include "chrome/browser/ui/webui_browser/webui_browser_window.h"
#include "ui/base/hit_test.h"
#include "ui/gfx/geometry/insets.h"
#include "ui/views/widget/desktop_aura/desktop_native_widget_aura.h"
#include "ui/views/widget/desktop_aura/desktop_window_tree_host_win.h"
#include "ui/views/widget/widget.h"
#include "ui/views/widget/widget_delegate.h"
#include "ui/views/window/native_frame_view.h"

namespace {

// The window without a title bar, because its page draws the buttons itself.
// Windows still draws the shadow and the rounded corners, and handles resizing
// and snapping.
class WebUIBrowserWindowTreeHostWin : public views::DesktopWindowTreeHostWin {
 public:
  using DesktopWindowTreeHostWin::DesktopWindowTreeHostWin;

 private:
  // views::DesktopWindowTreeHostWin:
  std::unique_ptr<views::FrameView> CreateFrameView() override {
    auto frame_view = std::make_unique<views::NativeFrameView>(GetWidget());
    // The other edges lie outside of the page, where Windows handles them.
    frame_view->set_non_client_hit_test_callback(base::BindRepeating(
        [](views::FrameView* frame_view, const gfx::Point& point) {
          constexpr int kEdge = 4;
          constexpr int kCorner = 16;
          const views::Widget* widget = frame_view->GetWidget();
          if (widget->IsMaximized() || widget->IsFullscreen() ||
              !widget->widget_delegate()->CanResize()) {
            return static_cast<int>(HTNOWHERE);
          }
          return frame_view->GetHTComponentForFrame(
              point, gfx::Insets::TLBR(kEdge, 0, 0, 0), kEdge, kCorner,
              /*can_resize=*/true);
        },
        // The view owns the callback.
        base::Unretained(frame_view.get())));
    return frame_view;
  }

  views::FrameMode GetFrameMode() const override {
    return views::FrameMode::SYSTEM_DRAWN_NO_CONTROLS;
  }

  bool GetClientAreaInsets(gfx::Insets* insets,
                           int frame_thickness) const override {
    if (IsFullscreen()) {
      *insets = gfx::Insets();
      return true;
    }
    // Any space at the top makes Windows draw its title bar there. Maximized
    // windows are larger than the screen by the width of their edges.
    *insets = gfx::Insets(frame_thickness);
    if (!IsMaximized()) {
      insets->set_top(0);
    }
    return true;
  }
};

class WebUIBrowserNativeWidgetWin : public views::DesktopNativeWidgetAura {
 public:
  explicit WebUIBrowserNativeWidgetWin(views::Widget* widget)
      : DesktopNativeWidgetAura(widget), widget_(widget) {}

 private:
  // views::DesktopNativeWidgetAura:
  void InitNativeWidget(views::Widget::InitParams params) override {
    params.desktop_window_tree_host =
        new WebUIBrowserWindowTreeHostWin(widget_, this);
    DesktopNativeWidgetAura::InitNativeWidget(std::move(params));
  }

  const raw_ptr<views::Widget> widget_;
};

}  // namespace

views::NativeWidget* WebUIBrowserWindow::CreateNativeWidget() {
  return new WebUIBrowserNativeWidgetWin(widget_.get());
}
