/** Runs synchronously in <head> before paint to avoid a dark flash on light theme. */
export const themeInitScript = `(function(){try{var t=localStorage.getItem("theme");var d=true;if(t==="light")d=false;else if(t==="dark")d=true;else if(t==="system")d=!window.matchMedia("(prefers-color-scheme: light)").matches;document.documentElement.classList.toggle("dark",d)}catch(e){}})();`;
