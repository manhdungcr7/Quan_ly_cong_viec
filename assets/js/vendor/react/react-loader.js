// React loader: prefer official builds if available; fallback to shim.
(function(){
  function log(msg){ try{ console.log('[ReactLoader]', msg); }catch{} }
  var hasOfficial = false;
  if(window.__REACT_OFFICIAL_PLACEHOLDER__ || window.__REACTDOM_OFFICIAL_PLACEHOLDER__){
    log('Official placeholders present (not real builds) – using shim');
  } else if(window.React && window.React.version && !window.React.__IS_OFFLINE_SHIM__) {
    hasOfficial = true; log('Using official React '+window.React.version);
  }
  // If later official scripts load (defer) after shim, they can override.
  window.addEventListener('load', function(){
    try {
      if(window.React && window.ReactDOM && !window.React.__IS_OFFLINE_SHIM__) {
        log('Final React runtime: '+window.React.version);
      } else if(window.React && window.React.__IS_OFFLINE_SHIM__) {
        log('Final React runtime: offline shim');
      }
      // (Removed auto-open of Exams module to avoid console warning
      // '[Dashboard] Exams module blocked (no explicit user action)'.
      // If you really need to auto open it somewhere, set window.__AUTO_OPEN_EXAMS = true
      // BEFORE dashboard initializes, or manually call dashboardManager.openExamsModule()
      // after setting dashboardManager._allowExams = true.)
      if (window.__AUTO_OPEN_EXAMS) {
        try {
          var dash = window.dashboardManager;
          if (dash && dash.openExamsModule) {
            dash._allowExams = true; // grant permission because this is an intentional auto-open
            setTimeout(function(){ dash.openExamsModule(); }, 150);
          }
        } catch(e) { log('Auto open exams error '+e); }
      }
    } catch(e){ log('Loader post-load error '+e); }
  });
})();
