# Applies Orb's patches to the pinned Chromium version, one commit each, on a new
# branch, and adds Orb's own files.
param([string] $Source, [string] $Branch = 'orb')
. "$PSScriptRoot\env.ps1"
$ErrorActionPreference = 'Continue'
if (-not $Source) { $Source = $Src }
git -C $Source switch -c $Branch "refs/tags/$Version"
if ($LASTEXITCODE -ne 0) { throw "The branch $Branch could not be created" }
$patches = Get-ChildItem "$Engine\patches\*.patch" | Sort-Object Name | ForEach-Object FullName
git -C $Source -c user.name=orb -c user.email=orb@localhost am --quiet --whitespace=nowarn @patches
if ($LASTEXITCODE -ne 0) { throw 'A patch does not fit. "git am --abort" in the source folder goes back.' }
Copy-Item "$Engine\files\*" $Source -Recurse -Force
git -C $Source add chrome
git -C $Source -c user.name=orb -c user.email=orb@localhost commit --quiet -m "Add Orb's own files"
"$($patches.Count) patches applied, own files added"
