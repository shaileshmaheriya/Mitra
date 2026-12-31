Mitra — Speak English  (phone version)
======================================
This is the same app as the Chrome extension, built to install on a
phone instead. Chrome on Android and iPhone does not support extensions
at all — there is no chrome://extensions page on a phone — so the
extension can only ever run on a computer. This folder is the phone answer.

IMPORTANT: it must be served over https
---------------------------------------
Chrome only gives a page the microphone on https (or on localhost).
Opening the file directly, or over http://192.168.x.x from your own
computer, will NOT get you a microphone. So put this folder online first.
Any of these is free and takes a few minutes:

  EASIEST — Netlify Drop
    1. On a computer, go to app.netlify.com/drop
    2. Sign in (free), then drag this whole folder onto the page
    3. You get an https link straight away. Open that link on your phone.

  GitHub Pages
    1. Create a free github.com account
    2. New repository -> upload these files -> Settings -> Pages
    3. Source: main branch, root. Your link appears in a minute.

  Cloudflare Pages — pages.cloudflare.com, same idea.

Put the link in a message to yourself so you can open it on the phone.

INSTALL IT AS AN APP
--------------------
Android (Chrome):
  Open the link -> menu (three dots) -> "Add to Home screen" / "Install app".
  It then opens full screen with its own icon, no address bar.
  Tap the microphone and choose Allow the first time. Chrome remembers it.

iPhone (Safari):
  Open the link -> Share -> "Add to Home Screen".
  Mitra will SPEAK to you, but iPhones cannot turn speech into text inside
  any browser, so use the Chat tab to type. This is an Apple limitation,
  not a fault in the app. For speaking practice use Android or a computer.

WHO CORRECTS YOU
----------------
Settings (the gear) -> "Who corrects you".
On a phone, choose GOOGLE (FREE KEY):
  aistudio.google.com -> sign in -> "Get API key". No card needed.
  Paste it in Settings and press "Test it".
"Free, on this computer" only works on desktop Chrome, so it will not
appear as an option on your phone.

WORKS WITHOUT A CONNECTION
--------------------------
Once installed, the app, the pictures and the whole course stay on your
phone. Only the corrections need the internet.

FILES
-----
index.html, app.js, img/, icons/, manifest.webmanifest, sw.js
That is the whole app. Point Capacitor at this folder when you want a
real Play Store build.
