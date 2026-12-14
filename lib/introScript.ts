export const INTRO_KEY = "tugz-intro-seen";

/**
 * Runs before first paint. Shows the intro once per browser session, and never for reduced motion, data saver or
 * deep links. Otherwise it holds the hero back for its entrance; globals.css releases it if scripts never load.
 */
export const introScript = (intro: boolean, intensity: number) =>
  `(function(d){try{if(matchMedia("(prefers-reduced-motion: reduce)").matches||${intensity <= 0})return;` +
  `var c=navigator.connection;if(${intro}&&!location.hash&&!sessionStorage.getItem("${INTRO_KEY}")&&!(c&&c.saveData))d.setAttribute("data-intro","play");` +
  `else d.classList.add("hero-wait")}catch(e){}})(document.documentElement)`;
