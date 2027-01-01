// BuildMitr login settings.
// Leave googleScriptUrl empty to run the website as a demo (data stays on each phone).
// Paste the "Web app URL" from your Google Apps Script deployment to turn on real logins and shared data.
window.BM_CONFIG = {
  googleScriptUrl: "https://script.google.com/macros/s/AKfycbzIsh0xQFoyfQSdqEJ37rJD1U18Xtqami-TphEAUtFWBdajh_t_c8NBwlGcUY5yHLYyrg/exec",   // e.g. "https://script.google.com/macros/s/AKfy..../exec"
  companyName: "BuildMitr",
  googleClientId: "852762182021-h1c5bu9h01phdhqrkgr95bncdco665a9.apps.googleusercontent.com",   // "Sign in with Google" (only works on https://buildmitr.github.io)
  gcalClientId: "618812342929-hd30t1csjeks2m4s7ocqok80o17pbcqp.apps.googleusercontent.com"   // Google Calendar updates only (project buildmitr-519506, account buildmitr01@gmail.com); sign-in stays on googleClientId
};
