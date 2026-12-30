// Keep the big numbers on one line: any that would be wider than its column is shrunk just enough to fit.
(() => {
	let queued = false;
	const fit = () => {
		queued = false;
		document.querySelectorAll("#m .n").forEach((n) => {
			n.style.fontSize = "";
			const w = n.clientWidth;
			if (!w || n.scrollWidth <= w) return;
			const size = parseFloat(getComputedStyle(n).fontSize);
			n.style.fontSize = Math.max(18, Math.floor((size * w) / n.scrollWidth)) + "px";
		});
	};
	const later = () => {
		if (!queued) {
			queued = true;
			requestAnimationFrame(fit);
		}
	};
	later();
	addEventListener("resize", later);
	document.fonts?.ready.then(later);
	// the city picker and the language switch swap the text in later
	const m = document.getElementById("m");
	if (m) new MutationObserver(later).observe(m, { childList: true, subtree: true, characterData: true });
})();
