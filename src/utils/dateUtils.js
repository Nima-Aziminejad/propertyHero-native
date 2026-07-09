const pad2 = (n) => (n < 10 ? `0${n}` : `${n}`);

/**
 * Format date string or object into "Fri, 17/9/2025"
 * Supports: "YYYY-MM-DD", "YYYY-M-D", or Date objects.
 */
export const formatPrettyDate = (input) => {
    if (!input) return "";

    let y, m, d;

    if (input instanceof Date) {
        if (isNaN(input)) return "";
        y = input.getFullYear();
        m = input.getMonth() + 1;
        d = input.getDate();
    } else {
        const s = String(input);
        const parts = s.split("-");
        if (parts.length === 3 && parts.every(p => /^\d+$/.test(p))) {
            y = Number(parts[0]);
            m = Number(parts[1]);
            d = Number(parts[2]);
        } else {
            const dt = new Date(s);
            if (isNaN(dt)) return "";
            y = dt.getFullYear();
            m = dt.getMonth() + 1;
            d = dt.getDate();
        }
    }

    const dtLocal = new Date(y, m - 1, d);
    if (isNaN(dtLocal)) return "";

    const weekday = dtLocal.toLocaleDateString("en-AU", { weekday: "short" });
    return `${weekday}, ${d}/${m}/${y}`;
};
