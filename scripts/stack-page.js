// Inline modal control: enforce apply-only close and validation
(function(){
  const modal = document.getElementById('modal');
  const settingsBtn = document.getElementById('settingsBtn');
  const applyBtn = document.getElementById('applySettingsBtn');
  const minInput = document.getElementById('stackRangeMin');
  const maxInput = document.getElementById('stackRangeMax');
  const selector = document.getElementById('stack-selector');
  const validationErrMsg = document.getElementById('validation-error-msg');

  // default validate function - returns true (can be overridden elsewhere)
  window.validate = function(){ 
    validationErrMsg.textContent = "";
    const min = Number(minInput.value);
    const max = Number(maxInput.value);
    if (!Number.isInteger(min) || min < 1 || min > 52 || !Number.isInteger(max) || max < 1 || max > 52) {
        validationErrMsg.textContent = "Stack range values must be between 1 and 52.";
        return false;
    }
    if (min > max) {
        validationErrMsg.textContent = "The start position must be less than or equal to the end position.";
        return false;
    }
    return true;
};


  function runValidate(){
    const ok = !!window.validate();
    if (!ok){
        applyBtn.disabled = true;
        // applyBtn.classList.add('disabled-btn');
        applyBtn.classList.add('btn-shake');
    } else {
        applyBtn.disabled = false;
        applyBtn.classList.remove('btn-shake');
    }
    return ok
    // if(applyBtn) applyBtn.disabled = !ok;
    // return ok;
  }

  // When modal is opened via settingsBtn, run validation and focus first control
  if(settingsBtn){
    settingsBtn.addEventListener('click', function(){
      // ensure next tick after modal is shown
      setTimeout(function(){
        runValidate();
        if(minInput) minInput.focus();
      }, 0);
    });
  }

  // Re-run validation when inputs change
  [minInput, maxInput, selector].forEach(el=>{
    if(!el) return;
    el.addEventListener('input', runValidate);
    el.addEventListener('change', runValidate);
  });

  // Apply button behavior
  if(applyBtn){
    applyBtn.addEventListener('click', function(){
      if(!runValidate()) return;
      saveSettings();
      // close modal
      if(modal){
        modal.classList.remove('show');
        document.body.style.overflow = '';
      }
    });
  }

  // Initialize button state
  runValidate();
})();
