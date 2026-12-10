(function(){
function lead(method){if(window.gtag){gtag('event','generate_lead',{method:method,page_path:location.pathname});}}
document.addEventListener('click',function(e){var a=e.target.closest('a');if(!a)return;var h=a.getAttribute('href')||'';
if(h.indexOf('tel:')===0)lead('call');else if(h.indexOf('sms:')===0)lead('text');else if(h.indexOf('mailto:')===0)lead('email');});
var f=document.querySelector('form.lead');if(f)f.addEventListener('submit',function(){lead('form');});
})();
