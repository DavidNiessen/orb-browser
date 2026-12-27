// ==UserScript==
// @name         Orb test script
// @version      1.0
// @match        http://127.0.0.1:8123/*
// @grant        GM_setValue
// @grant        GM_getValue
// ==/UserScript==
GM_setValue('n', (GM_getValue('n', 0)) + 1); document.title = 'changed by a user script ' + GM_getValue('n');
