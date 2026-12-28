// By The_headphones
//
// Box art for the GameHub shelf. Each game's "art" key in games.json picks
// one of the presets below. A game with no art key (or an unknown one) gets
// a generated cover in a colour picked from its title, so new games never
// show up blank.
//
// Every cover is drawn into a 176 x 240 SVG (the same 11:15 shape as the box).

const GameCovers = (() => {

    const W = 176;
    const H = 240;

    let uidCounter = 0;


    function hashString(text) {
        let h = 2166136261;

        for (let i = 0; i < text.length; i++) {
            h ^= text.charCodeAt(i);
            h = Math.imul(h, 16777619);
        }

        return h >>> 0;
    }


    // Small seeded random generator so a game's cover looks the same on every visit.
    function seededRandom(seed) {
        let a = seed || 1;

        return () => {
            a = (a + 0x6D2B79F5) | 0;
            let t = Math.imul(a ^ (a >>> 15), 1 | a);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }


    const n1 = value => Math.round(value * 10) / 10;

    const points = list =>
        list.map(([x, y]) => `${n1(x)},${n1(y)}`).join(" ");

    const escapeXml = text =>
        String(text)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");


    /*
        Isometric cube helper for the block-world covers.
        Grid x runs down-right, grid y runs down-left, z is up.
    */

    function isoCube(origin, size, x, y, z, colors) {
        const a = size * 0.866;
        const b = size * 0.5;
        const p = (gx, gy, gz) => [
            origin[0] + (gx - gy) * a,
            origin[1] + (gx + gy) * b - gz * size
        ];

        const top = [p(x, y, z + 1), p(x + 1, y, z + 1), p(x + 1, y + 1, z + 1), p(x, y + 1, z + 1)];
        const left = [p(x, y + 1, z + 1), p(x + 1, y + 1, z + 1), p(x + 1, y + 1, z), p(x, y + 1, z)];
        const right = [p(x + 1, y, z + 1), p(x + 1, y + 1, z + 1), p(x + 1, y + 1, z), p(x + 1, y, z)];

        let svg =
            `<polygon points="${points(left)}" fill="${colors.left}"/>` +
            `<polygon points="${points(right)}" fill="${colors.right}"/>`;

        // A strip of grass hanging over the top of the side faces.
        if (colors.fringe) {
            const f = 0.28;
            const lerp = (p1, p2) => [p1[0] + (p2[0] - p1[0]) * f, p1[1] + (p2[1] - p1[1]) * f];
            const leftFringe = [left[0], left[1], lerp(left[1], left[2]), lerp(left[0], left[3])];
            const rightFringe = [right[0], right[1], lerp(right[1], right[2]), lerp(right[0], right[3])];

            svg +=
                `<polygon points="${points(leftFringe)}" fill="${colors.fringe}"/>` +
                `<polygon points="${points(rightFringe)}" fill="${colors.fringeDark}"/>`;
        }

        svg += `<polygon points="${points(top)}" fill="${colors.top}"/>`;

        return svg;
    }


    // Hexagon outline with one side left open.
    // Blocky skyline from left to right, used for the night cover.
    function blockSkyline(rand, base, low, high, step) {
        let d = `M0,${H}L0,${base}`;
        let height = low + rand() * (high - low);

        for (let x = 0; x < W; x += step) {
            height = Math.max(low, Math.min(high, height + (rand() - 0.5) * step * 1.6));
            const y = Math.round(base - height);
            d += `L${x},${y}L${x + step},${y}`;
        }

        return d + `L${W},${H}Z`;
    }


    /*
        Presets. Each one sets the cover colours, how the title is set, and
        draws its artwork. `id(name)` makes ids unique per cover so gradients
        on one box never collide with another box's.
    */

    const presets = {

        blocks: {
            bg: "#1f4a3a",
            ink: "#f6ead2",
            spine: "#c9873e",
            spineInk: "#2a1a0c",
            title: { size: 3.0, weight: 900, stretch: 78, tracking: "-0.01em" },

            // Painted wooden number blocks in a slotted tray, on green felt.
            draw(id) {
                const paint = {
                    2: "#f3e3c3", 4: "#f0c987", 8: "#e9965a", 16: "#d9623d",
                    32: "#b8433d", 64: "#8e4a7a", 128: "#4f6fa8", 256: "#2f8a8a"
                };
                const board = [
                    [0, 2, 0, 4],
                    [8, 0, 16, 0],
                    [2, 32, 0, 64],
                    [128, 0, 256, 8]
                ];
                const digit = { 1: 12, 2: 10.5, 3: 8.4 };

                let svg =
                    `<defs><pattern id="${id("felt")}" width="4" height="4" patternUnits="userSpaceOnUse">` +
                    `<rect width="4" height="4" fill="#1f4a3a"/><rect width="1" height="1" fill="#24543f"/></pattern></defs>` +
                    `<rect width="${W}" height="${H}" fill="url(#${id("felt")})"/>` +
                    // tray: shadow, wood frame, lit top edge
                    `<rect x="31" y="114" width="118" height="118" rx="6" fill="#0d2219" opacity=".55"/>` +
                    `<rect x="29" y="108" width="118" height="118" rx="6" fill="#9a6230"/>` +
                    `<rect x="29" y="108" width="118" height="3.5" rx="1.75" fill="#d9a066"/>`;

                board.forEach((row, r) => row.forEach((value, c) => {
                    const x = 35 + c * 28;
                    const y = 115 + r * 28;

                    // recessed slot
                    svg += `<rect x="${x}" y="${y}" width="24" height="24" rx="3" fill="#6e4220"/>` +
                        `<rect x="${x}" y="${y}" width="24" height="2.5" fill="#55321a"/>`;

                    if (!value) return;

                    const dark = value <= 4;
                    svg +=
                        // darker side edge, then the bevelled top face
                        `<rect x="${x}" y="${y - 1.5}" width="24" height="24" rx="3" fill="${paint[value]}"/>` +
                        `<rect x="${x}" y="${y - 1.5}" width="24" height="24" rx="3" fill="#000" opacity=".28"/>` +
                        `<rect x="${x}" y="${y - 4}" width="24" height="22" rx="3" fill="${paint[value]}"/>` +
                        `<rect x="${x + 2}" y="${y - 3}" width="20" height="1.6" rx=".8" fill="#fff" opacity=".35"/>` +
                        `<text x="${x + 12}" y="${y + 7}" text-anchor="middle" dominant-baseline="central" ` +
                        `font-family="'Archivo Variable', Arial, sans-serif" font-weight="850" ` +
                        `font-size="${digit[String(value).length]}" fill="${dark ? "#4a3220" : "#fff6e8"}">${value}</text>`;
                }));

                return svg;
            }
        },


        shutter: {
            bg: "#15120f",
            ink: "#f2e9dc",
            spine: "#f0a020",
            spineInk: "#15120f",
            title: { size: 3.1, weight: 900, stretch: 70, upper: true, tracking: "0.01em" },

            // A camera iris half closed, with the orbiting marker inside its opening.
            draw(id) {
                const cx = 88;
                const cy = 160;
                const blades = 7;
                const inner = 27;
                const outer = 64;
                const turn = -0.4;
                const vertex = i => {
                    const a = (i / blades) * Math.PI * 2 + turn;
                    return [cx + Math.cos(a) * inner, cy + Math.sin(a) * inner];
                };

                let svg =
                    `<rect width="${W}" height="${H}" fill="#15120f"/>` +
                    `<circle cx="${cx}" cy="${cy}" r="${outer + 9}" fill="#221d18"/>` +
                    `<circle cx="${cx}" cy="${cy}" r="${outer}" fill="#f0a020"/>`;

                // Each blade edge runs on from one corner of the opening to the rim.
                for (let i = 0; i < blades; i++) {
                    const [x0, y0] = vertex(i - 1);
                    const [x1, y1] = vertex(i);
                    const dx = x1 - x0;
                    const dy = y1 - y0;
                    const len = Math.hypot(dx, dy);
                    // distance along the edge direction to reach the rim
                    const ux = dx / len;
                    const uy = dy / len;
                    const px = x1 - cx;
                    const py = y1 - cy;
                    const dot = px * ux + py * uy;
                    const t = -dot + Math.sqrt(dot * dot - (px * px + py * py - outer * outer));
                    const [x2, y2] = [x1 + ux * t, y1 + uy * t];
                    const [nx, ny] = vertex(i + 1);

                    svg += `<polygon points="${points([[x1, y1], [x2, y2], [nx + (x2 - x1) * 0.02, ny + (y2 - y1) * 0.02]])}" ` +
                        `fill="${i % 2 ? "#d8880f" : "#f0a020"}"/>` +
                        `<line x1="${n1(x1)}" y1="${n1(y1)}" x2="${n1(x2)}" y2="${n1(y2)}" stroke="#7a4a08" stroke-width="1.4"/>`;
                }

                const opening = [];
                for (let i = 0; i < blades; i++) opening.push(vertex(i));

                svg +=
                    `<polygon points="${points(opening)}" fill="#15120f"/>` +
                    `<circle cx="${cx}" cy="${cy}" r="7" fill="none" stroke="#f2e9dc" stroke-width="2"/>` +
                    `<circle cx="${cx + 15}" cy="${cy - 6}" r="3.4" fill="#f2e9dc"/>` +
                    `<circle cx="${cx}" cy="${cy}" r="${outer}" fill="none" stroke="#ffd27a" stroke-width="1.2" opacity=".6"/>`;

                return svg;
            }
        },


        isle: {
            bg: "#bfe3ec",
            ink: "#24414b",
            spine: "#e2734f",
            spineInk: "#fff6ea",
            title: { size: 3.0, weight: 900, stretch: 80, tracking: "-0.01em" },

            // A little floating island of toy blocks, with a round tree and a lantern.
            draw(id) {
                const top = { top: "#9fd38a", left: "#7fb56e", right: "#6a9c5c" };
                const sand = { top: "#f2d9a4", left: "#ddbd84", right: "#c9a670" };
                const soil = { top: "#c98f64", left: "#b67a52", right: "#9d6644" };
                const stone = { top: "#a7a3b5", left: "#8d899d", right: "#787488" };
                const clay = { top: "#f08d6c", left: "#e2734f", right: "#c95f3e" };
                const trunk = { top: "#a8774f", left: "#8f613d", right: "#7a5132" };
                const leaf = { top: "#7cc6a0", left: "#5fae87", right: "#4c9572" };
                const lamp = { top: "#fff2b0", left: "#ffd86a", right: "#f2c24a" };

                const cubes = [];
                const add = (x, y, z, colors) => cubes.push({ x, y, z, colors });

                // underside tapers down: stone at the bottom, soil, then the top layer
                for (let x = 0; x < 4; x++) for (let y = 0; y < 4; y++) {
                    add(x, y, 2, (x === 3 || y === 3) ? sand : top);
                    add(x, y, 1, soil);
                    if (x > 0 && y > 0 && x < 3 && y < 3) add(x, y, 0, stone);
                }

                add(0, 0, 3, trunk); add(0, 0, 4, trunk);
                add(0, 0, 5, leaf); add(1, 0, 5, leaf); add(0, 1, 5, leaf); add(0, 0, 6, leaf);
                add(2, 1, 3, clay); add(2, 1, 4, clay); add(1, 2, 3, clay);
                add(3, 2, 3, lamp);

                cubes.sort((a, b) => (a.x + a.y) - (b.x + b.y) || a.z - b.z);

                let svg =
                    `<defs><linearGradient id="${id("sky")}" x1="0" y1="0" x2="0" y2="1">` +
                    `<stop offset="0" stop-color="#9fd3e4"/><stop offset="1" stop-color="#f6e7cf"/>` +
                    `</linearGradient></defs>` +
                    `<rect width="${W}" height="${H}" fill="url(#${id("sky")})"/>` +
                    `<g fill="#fff" opacity=".8">` +
                    `<ellipse cx="34" cy="112" rx="22" ry="7"/><ellipse cx="44" cy="106" rx="12" ry="7"/>` +
                    `<ellipse cx="146" cy="214" rx="26" ry="7"/><ellipse cx="136" cy="208" rx="13" ry="7"/>` +
                    `</g>` +
                    `<circle cx="140" cy="100" r="9" fill="#fff6d8"/>`;

                cubes.forEach(c => {
                    svg += isoCube([88, 150], 15, c.x, c.y, c.z, c.colors);
                });

                return svg;
            }
        },


        "voxel-night": {
            bg: "#171a3a",
            ink: "#f3efd6",
            spine: "#2b2357",
            spineInk: "#f3efd6",
            title: { size: 2.6, weight: 800, stretch: 62, upper: true, tracking: "0.01em" },

            draw(id, rand) {
                let svg =
                    `<defs><linearGradient id="${id("night")}" x1="0" y1="0" x2="0" y2="1">` +
                    `<stop offset="0" stop-color="#0f1233"/><stop offset="1" stop-color="#2d2254"/>` +
                    `</linearGradient></defs>` +
                    `<rect width="${W}" height="${H}" fill="url(#${id("night")})"/>`;

                for (let i = 0; i < 28; i++) {
                    const size = 1.2 + rand() * 1.8;
                    svg += `<rect x="${n1(rand() * W)}" y="${n1(70 + rand() * 100)}" width="${n1(size)}" ` +
                        `height="${n1(size)}" fill="#f3efd6" opacity="${n1(0.3 + rand() * 0.6)}"/>`;
                }

                svg +=
                    `<rect x="118" y="84" width="28" height="28" fill="#f3efd6"/>` +
                    `<rect x="124" y="90" width="6" height="6" fill="#dcd4b3"/>` +
                    `<rect x="136" y="100" width="5" height="5" fill="#dcd4b3"/>` +
                    `<rect x="126" y="104" width="4" height="4" fill="#dcd4b3"/>` +
                    `<path d="${blockSkyline(rand, 214, 18, 54, 11)}" fill="#2f2864"/>` +
                    `<path d="${blockSkyline(rand, 232, 14, 34, 8)}" fill="#0b0c20"/>` +
                    // A little hut with a lit window.
                    `<rect x="30" y="178" width="30" height="30" fill="#0b0c20"/>` +
                    `<polygon points="26,180 45,164 64,180" fill="#0b0c20"/>` +
                    `<rect x="40" y="188" width="8" height="8" fill="#ffb347"/>`;

                return svg;
            }
        },


        snake: {
            bg: "#13261b",
            ink: "#c6f36a",
            spine: "#c6f36a",
            spineInk: "#13261b",
            title: { size: 2.9, weight: 900, stretch: 88, lower: true, tracking: "-0.01em" },

            draw() {
                let svg = `<rect width="${W}" height="${H}" fill="#13261b"/><g stroke="#1b3426" stroke-width="1">`;

                for (let v = 16; v < W; v += 16) svg += `<path d="M${v},0V${H}"/>`;
                for (let v = 16; v < H; v += 16) svg += `<path d="M0,${v}H${W}"/>`;
                svg += `</g>`;

                const body = "M24,200 L24,152 L72,152 L72,104 L136,104 L136,168 L108,168";

                svg +=
                    `<path d="${body}" fill="none" stroke="#b8ec5c" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>` +
                    `<path d="${body}" fill="none" stroke="#8fc93f" stroke-width="13" stroke-dasharray="1.6 14.4"/>` +
                    `<rect x="94" y="159" width="20" height="18" rx="6" fill="#c9f56e"/>` +
                    `<circle cx="99" cy="164" r="2.2" fill="#13261b"/>` +
                    `<circle cx="99" cy="172" r="2.2" fill="#13261b"/>` +
                    `<path d="M94,168 H87 M87,168 l-3,-3 M87,168 l-3,3" stroke="#ff4f64" stroke-width="1.6" stroke-linecap="round"/>` +
                    `<circle cx="56" cy="168" r="6.5" fill="#ff4f64"/>` +
                    `<path d="M56,161.5 q3,-5 7,-4 q-2,4 -7,4z" fill="#62ff8a"/>`;

                return svg;
            }
        },


        glider: {
            bg: "#24305e",
            ink: "#fff3e0",
            spine: "#e8733a",
            spineInk: "#1b1830",
            title: { size: 2.9, weight: 900, stretch: 76 },

            // A paper plane over rooftops at dusk, between a chimney stack and a hanging sign.
            draw(id) {
                const windows = (x, y, cols, rows, lit) => {
                    let w = "";
                    for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
                        w += `<rect x="${x + c * 7}" y="${y + r * 9}" width="3" height="4" fill="${(c + r * 2) % lit ? "#3a3560" : "#ffcf7a"}"/>`;
                    }
                    return w;
                };

                return `<defs><linearGradient id="${id("dusk")}" x1="0" y1="0" x2="0" y2="1">` +
                    `<stop offset="0" stop-color="#24305e"/><stop offset="1" stop-color="#f08a4b"/>` +
                    `</linearGradient></defs>` +
                    `<rect width="${W}" height="${H}" fill="url(#${id("dusk")})"/>` +
                    // far skyline, paler
                    `<path d="M0,198 V170 H14 V158 H30 V176 H46 V150 H58 V166 H78 V160 H96 V178 H112 V154 H126 V170 H146 V162 H162 V174 H176 V240 H0Z" fill="#c86a54" opacity=".55"/>` +
                    // near rooftops
                    `<path d="M0,240 V206 H40 V196 H74 V212 H118 V200 H176 V240Z" fill="#2a2342"/>` +
                    windows(6, 214, 4, 2, 3) + windows(124, 208, 7, 3, 4) +
                    // chimney stack from below
                    `<rect x="84" y="150" width="22" height="64" fill="#7a3b33"/>` +
                    `<rect x="84" y="150" width="6" height="64" fill="#9b4c40"/>` +
                    `<rect x="80" y="144" width="30" height="8" fill="#5c2c27"/>` +
                    `<g stroke="#5c2c27" stroke-width="1">` +
                    `<line x1="84" y1="162" x2="106" y2="162"/><line x1="84" y1="176" x2="106" y2="176"/><line x1="84" y1="190" x2="106" y2="190"/></g>` +
                    // hanging sign from above
                    `<line x1="140" y1="0" x2="140" y2="96" stroke="#1b1830" stroke-width="1.5"/>` +
                    `<line x1="158" y1="0" x2="158" y2="96" stroke="#1b1830" stroke-width="1.5"/>` +
                    `<rect x="132" y="96" width="34" height="22" fill="#1b1830"/>` +
                    `<rect x="135" y="99" width="28" height="16" fill="none" stroke="#ffcf7a" stroke-width="1.5"/>` +
                    // the plane: lit top fold, shaded underside
                    `<g transform="rotate(-12 50 132)">` +
                    `<polygon points="22,128 78,132 40,140" fill="#d9d2c4"/>` +
                    `<polygon points="22,128 78,132 36,120" fill="#fffaf0"/>` +
                    `<polygon points="40,140 78,132 46,134" fill="#b3aa99"/>` +
                    `</g>` +
                    `<path d="M10,150 q14,-6 22,-14" fill="none" stroke="#fff3e0" stroke-width="1.4" stroke-dasharray="2 4" opacity=".7"/>`;
            }
        },


        slope: {
            bg: "#0a0814",
            ink: "#57f6ff",
            spine: "#ff38c7",
            spineInk: "#0a0814",
            title: { size: 2.5, weight: 900, stretch: 118, upper: true, skew: true, offsetShadow: "#ff38c7" },

            draw(id, rand) {
                const vx = 88;
                const vy = 108;
                const leftAt = y => 84 + (-24 - 84) * (y - vy) / (H - vy);
                const rightAt = y => 92 + (200 - 92) * (y - vy) / (H - vy);

                let svg =
                    `<defs>` +
                    `<linearGradient id="${id("sky")}" x1="0" y1="0" x2="0" y2="1">` +
                    `<stop offset="0" stop-color="#07060e"/><stop offset="1" stop-color="#1b0f34"/></linearGradient>` +
                    `<radialGradient id="${id("ball")}" cx=".35" cy=".3" r=".75">` +
                    `<stop offset="0" stop-color="#d9fdff"/><stop offset=".45" stop-color="#57f6ff"/>` +
                    `<stop offset="1" stop-color="#167dff"/></radialGradient>` +
                    `</defs>` +
                    `<rect width="${W}" height="${vy}" fill="url(#${id("sky")})"/>` +
                    `<rect y="${vy}" width="${W}" height="${H - vy}" fill="#05040a"/>`;

                for (let i = 0; i < 22; i++) {
                    svg += `<circle cx="${n1(rand() * W)}" cy="${n1(60 + rand() * 44)}" r="${n1(0.4 + rand() * 0.8)}" ` +
                        `fill="#d5ddff" opacity="${n1(0.3 + rand() * 0.6)}"/>`;
                }

                svg += `<polygon points="${points([[84, vy], [92, vy], [200, H], [-24, H]])}" fill="#140a2c"/>` +
                    `<g stroke="#57f6ff" stroke-width="1.1" opacity=".75">`;

                for (let k = 1; k < 8; k++) {
                    const bottomX = -24 + k * 28;
                    const topX = 84 + (8 * k) / 8;
                    svg += `<path d="M${n1(topX)},${vy} L${n1(bottomX)},${H}"/>`;
                }

                [0.16, 0.3, 0.46, 0.64, 0.84].forEach(t => {
                    const y = vy + (H - vy) * t * t * 1.2;
                    if (y < H) svg += `<path d="M${n1(leftAt(y))},${n1(y)} H${n1(rightAt(y))}"/>`;
                });

                svg += `</g>` +
                    `<path d="M84,${vy} L-24,${H} M92,${vy} L200,${H}" stroke="#ff38c7" stroke-width="2.6"/>` +
                    `<path d="M0,${vy} H${W}" stroke="#ff38c7" stroke-width="1" opacity=".6"/>` +
                    `<rect x="104" y="140" width="12" height="10" fill="#ff38c7"/>` +
                    `<rect x="104" y="140" width="12" height="3" fill="#ff7df0"/>` +
                    `<rect x="62" y="124" width="7" height="6" fill="#ffe45e"/>` +
                    `<g stroke="#57f6ff" stroke-width="1.6" stroke-linecap="round" opacity=".55">` +
                    `<path d="M66,214 L52,232 M74,218 L66,236 M118,214 L132,232 M110,218 L118,236"/></g>` +
                    `<ellipse cx="92" cy="206" rx="13" ry="3.2" fill="#000" opacity=".6"/>` +
                    `<circle cx="92" cy="192" r="14" fill="url(#${id("ball")})"/>`;

                return svg;
            }
        },


        paint: {
            bg: "#f3ecdf",
            ink: "#1f1a15",
            spine: "#cf4b28",
            spineInk: "#f3ecdf",
            title: { size: 2.9, weight: 850, stretch: 78 },

            draw() {
                const pivotX = 88;
                const pivotY = 226;
                const chipW = 34;
                const chipH = 148;

                const chip = (angle, swatches, eyes) => {
                    const x = pivotX - chipW / 2;
                    const y = pivotY - chipH;
                    let g = `<g transform="rotate(${angle} ${pivotX} ${pivotY})">` +
                        `<rect x="${x}" y="${y}" width="${chipW}" height="${chipH}" rx="3" fill="#fffaf0" ` +
                        `stroke="#1f1a15" stroke-opacity=".14"/>`;

                    swatches.forEach((color, i) => {
                        g += `<rect x="${x + 4}" y="${y + 4 + i * 42}" width="${chipW - 8}" height="40" fill="${color}"/>`;
                    });

                    g += `<rect x="${x + 5}" y="${y + chipH - 11}" width="16" height="2.4" fill="#1f1a15" opacity=".3"/>`;

                    // The hider: a chip the same colour as the wall, peeking out.
                    if (eyes) {
                        const ey = y + 4 + 42 + 20;
                        g += `<g stroke="#1f1a15" stroke-width="1.2">` +
                            `<ellipse cx="${pivotX - 5.5}" cy="${ey}" rx="4.3" ry="5.2" fill="#fff"/>` +
                            `<ellipse cx="${pivotX + 5.5}" cy="${ey}" rx="4.3" ry="5.2" fill="#fff"/></g>` +
                            `<circle cx="${pivotX - 7}" cy="${ey + 1}" r="2" fill="#1f1a15"/>` +
                            `<circle cx="${pivotX + 4}" cy="${ey + 1}" r="2" fill="#1f1a15"/>`;
                    }

                    return g + `</g>`;
                };

                return `<rect width="${W}" height="${H}" fill="#f3ecdf"/>` +
                    chip(-38, ["#f0b3a1", "#e07a5c", "#cf4b28"]) +
                    chip(38, ["#d8cfc2", "#a59a8b", "#4f463d"]) +
                    chip(-19, ["#f6d48a", "#efbd52", "#e9a92a"]) +
                    chip(19, ["#9fd0c9", "#4f9f97", "#17756f"]) +
                    chip(0, ["#efe7d8", "#e8dfcd", "#d9cdb6"], true) +
                    `<circle cx="${pivotX}" cy="${pivotY - 12}" r="4.2" fill="#82776a" stroke="#4f463d" stroke-width="1.2"/>`;
            }
        }
    };


    // Fallback for games without an art key: stripes and a big initial.
    function generatedPreset(game) {
        const hue = hashString(game.title || game.id || "game") % 360;

        return {
            bg: `hsl(${hue} 40% 20%)`,
            ink: `hsl(${hue} 60% 90%)`,
            spine: `hsl(${hue} 55% 56%)`,
            spineInk: `hsl(${hue} 45% 12%)`,
            title: { size: 2.5, weight: 850, stretch: 75 },

            draw(id) {
                const letter = escapeXml((game.title || "?").trim().charAt(0).toUpperCase());

                return `<defs><pattern id="${id("stripes")}" width="18" height="18" patternUnits="userSpaceOnUse" ` +
                    `patternTransform="rotate(-30)"><rect width="9" height="18" fill="hsl(${hue} 45% 26%)"/></pattern></defs>` +
                    `<rect width="${W}" height="${H}" fill="hsl(${hue} 40% 20%)"/>` +
                    `<rect width="${W}" height="${H}" fill="url(#${id("stripes")})"/>` +
                    `<text x="88" y="214" text-anchor="middle" font-family="'Archivo Variable', Arial, sans-serif" ` +
                    `font-weight="900" font-size="150" style="font-stretch: 75%" fill="none" ` +
                    `stroke="hsl(${hue} 65% 64%)" stroke-width="2.5">${letter}</text>`;
            }
        };
    }


    function get(game) {
        const preset = presets[game.art] || generatedPreset(game);
        const seed = hashString(String(game.id || game.title));

        return {
            bg: preset.bg,
            ink: preset.ink,
            spine: preset.spine,
            spineInk: preset.spineInk,
            title: preset.title,
            lean: (seededRandom(seed)() - 0.5) * 7,

            // Returns a fresh <svg> string each call, with its own ids.
            svg(className) {
                const uid = `cv${++uidCounter}`;
                const id = name => `${uid}-${name}`;
                const inner = preset.draw(id, seededRandom(seed));

                return `<svg class="${className}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" ` +
                    `aria-hidden="true" focusable="false">${inner}</svg>`;
            }
        };
    }


    // A decorative barcode for the back of the box (not a real code).
    function barcode(seedText) {
        const rand = seededRandom(hashString(seedText));
        let x = 0;
        let bars = "";

        for (let i = 0; i < 34; i++) {
            const width = 1 + Math.floor(rand() * 3);
            if (i % 2 === 0) bars += `<rect x="${x}" width="${width}" height="30" fill="currentColor"/>`;
            x += width;
        }

        return `<svg class="barcode" viewBox="0 0 ${x} 30" preserveAspectRatio="none" aria-hidden="true" ` +
            `focusable="false">${bars}</svg>`;
    }


    return { get, barcode };

})();
