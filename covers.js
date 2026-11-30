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
    function openHexagon(cx, cy, r, gap, rotation) {
        const vertex = k => {
            const angle = ((60 * k + rotation) * Math.PI) / 180;
            return [cx + r * Math.cos(angle), cy + r * Math.sin(angle)];
        };

        let d = "";

        for (let i = 1; i <= 6; i++) {
            const [x, y] = vertex(gap + i);
            d += `${i === 1 ? "M" : "L"}${n1(x)},${n1(y)}`;
        }

        return d;
    }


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

        tiles: {
            bg: "#efe1c6",
            ink: "#3a2618",
            spine: "#c8552f",
            spineInk: "#fff4e3",
            title: { size: 4.6, weight: 900, stretch: 100, tracking: "-0.02em" },

            draw() {
                const fills = {
                    2: "#f8efdc", 4: "#f4e0bb", 8: "#f0a868", 16: "#ea8a4c",
                    32: "#e2683c", 128: "#e7c55c", 512: "#d9a33a", 1024: "#c8552f", 2048: "#3a2618"
                };
                const board = [
                    [2, 0, 4, 0],
                    [0, 8, 16, 0],
                    [32, 0, 128, 2],
                    [512, 1024, 0, 2048]
                ];
                const cell = (col, row) => [24 + col * 33, 88 + row * 33];
                const digitSize = { 1: 15, 2: 13, 3: 11, 4: 8.6 };

                let svg =
                    `<rect width="${W}" height="${H}" fill="#efe1c6"/>` +
                    `<rect x="20" y="89" width="136" height="136" rx="8" fill="#3a2618" opacity=".16"/>` +
                    `<rect x="20" y="84" width="136" height="136" rx="8" fill="#b89f82"/>`;

                board.forEach((rowValues, row) => {
                    rowValues.forEach((value, col) => {
                        const [x, y] = cell(col, row);

                        if (!value) {
                            svg += `<rect x="${x}" y="${y}" width="29" height="29" rx="4" fill="#cdb79a"/>`;
                            return;
                        }

                        // The 8 is mid-slide: leave a fading trail behind it.
                        if (value === 8) {
                            svg +=
                                `<rect x="${x - 22}" y="${y}" width="29" height="29" rx="4" fill="${fills[8]}" opacity=".18"/>` +
                                `<rect x="${x - 11}" y="${y}" width="29" height="29" rx="4" fill="${fills[8]}" opacity=".38"/>`;
                        }

                        const dark = value <= 4;
                        svg +=
                            `<rect x="${x}" y="${y}" width="29" height="29" rx="4" fill="${fills[value]}"/>` +
                            `<text x="${x + 14.5}" y="${y + 15}" text-anchor="middle" dominant-baseline="central" ` +
                            `font-family="'Archivo Variable', Arial, sans-serif" font-weight="800" ` +
                            `font-size="${digitSize[String(value).length]}" fill="${dark ? "#5b4330" : "#fff6e8"}">${value}</text>`;
                    });
                });

                return svg;
            }
        },


        hexagon: {
            bg: "#111114",
            ink: "#f5f5f0",
            spine: "#ffd21f",
            spineInk: "#111114",
            title: { size: 2.5, weight: 850, stretch: 112, align: "center", upper: true, tracking: "0.02em" },

            draw() {
                const cx = 88;
                const cy = 160;

                let svg = `<rect width="${W}" height="${H}" fill="#111114"/>`;

                for (let k = 0; k < 6; k++) {
                    const a0 = ((k * 60 + 15) * Math.PI) / 180;
                    const a1 = (((k + 1) * 60 + 15) * Math.PI) / 180;
                    svg += `<polygon points="${points([
                        [cx, cy],
                        [cx + 400 * Math.cos(a0), cy + 400 * Math.sin(a0)],
                        [cx + 400 * Math.cos(a1), cy + 400 * Math.sin(a1)]
                    ])}" fill="${k % 2 ? "#1d1d24" : "#141418"}"/>`;
                }

                const rings = [
                    [28, 5, 0, "#f5f5f0"],
                    [48, 6, 2, "#f5f5f0"],
                    [70, 7, 4, "#ffd21f"],
                    [96, 9, 1, "#f5f5f0"]
                ];

                rings.forEach(([r, width, gap, color]) => {
                    svg += `<path d="${openHexagon(cx, cy, r, gap, 15)}" fill="none" stroke="${color}" ` +
                        `stroke-width="${width}" stroke-linejoin="miter"/>`;
                });

                const core = [];
                for (let k = 0; k < 6; k++) {
                    const a = ((60 * k + 15) * Math.PI) / 180;
                    core.push([cx + 12 * Math.cos(a), cy + 12 * Math.sin(a)]);
                }
                svg += `<polygon points="${points(core)}" fill="#f5f5f0"/>`;

                // The player's little arrow, orbiting the centre.
                const pa = (-70 * Math.PI) / 180;
                const tip = [cx + 22 * Math.cos(pa), cy + 22 * Math.sin(pa)];
                const side = 4.6;
                const back = [cx + 16 * Math.cos(pa), cy + 16 * Math.sin(pa)];
                const perp = [-Math.sin(pa) * side, Math.cos(pa) * side];
                svg += `<polygon points="${points([
                    tip,
                    [back[0] + perp[0], back[1] + perp[1]],
                    [back[0] - perp[0], back[1] - perp[1]]
                ])}" fill="#ffd21f"/>`;

                return svg;
            }
        },


        "voxel-day": {
            bg: "#9fd1ef",
            ink: "#16240f",
            spine: "#4f8a2f",
            spineInk: "#f4f9e8",
            title: { size: 2.6, weight: 900, stretch: 75 },

            draw(id) {
                const grass = { top: "#7cc152", left: "#8b5a2b", right: "#6f4622", fringe: "#62a23d", fringeDark: "#4f8a30" };
                const dirt = { top: "#9a6a39", left: "#8b5a2b", right: "#6f4622" };
                const trunk = { top: "#8a6a43", left: "#6b4a2b", right: "#563a21" };
                const leaves = { top: "#58a640", left: "#3f822e", right: "#316c23" };

                const heights = [
                    [3, 2, 2, 1],
                    [2, 2, 1, 1],
                    [2, 1, 1, 1],
                    [1, 1, 1, 0]
                ];

                const cubes = [];

                heights.forEach((row, x) => {
                    row.forEach((h, y) => {
                        for (let z = 0; z < h; z++) {
                            cubes.push({ x, y, z, colors: z === h - 1 ? grass : dirt });
                        }
                    });
                });

                // A small tree on top of the (1,1) column.
                cubes.push({ x: 1, y: 1, z: 2, colors: trunk });
                cubes.push({ x: 1, y: 1, z: 3, colors: trunk });

                for (let lx = 0; lx <= 2; lx++) {
                    for (let ly = 0; ly <= 2; ly++) {
                        if (lx === 1 && ly === 1) continue;
                        cubes.push({ x: lx, y: ly, z: 4, colors: leaves });
                    }
                }
                cubes.push({ x: 1, y: 1, z: 4, colors: leaves });
                cubes.push({ x: 1, y: 1, z: 5, colors: leaves });

                cubes.sort((a, b) => (a.x + a.y) - (b.x + b.y) || a.z - b.z);

                let svg =
                    `<defs><linearGradient id="${id("sky")}" x1="0" y1="0" x2="0" y2="1">` +
                    `<stop offset="0" stop-color="#7fc3ea"/><stop offset="1" stop-color="#d4ecf6"/>` +
                    `</linearGradient></defs>` +
                    `<rect width="${W}" height="${H}" fill="url(#${id("sky")})"/>` +
                    `<rect x="136" y="86" width="22" height="22" fill="#fff3c4"/>` +
                    `<g fill="#fff" opacity=".85">` +
                    `<rect x="12" y="104" width="38" height="9"/><rect x="22" y="96" width="18" height="8"/>` +
                    `<rect x="118" y="128" width="44" height="9"/><rect x="130" y="120" width="20" height="8"/>` +
                    `</g>`;

                cubes.forEach(c => {
                    svg += isoCube([88, 157], 16, c.x, c.y, c.z, c.colors);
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


        pipes: {
            bg: "#ffb26b",
            ink: "#20264a",
            spine: "#2f8a47",
            spineInk: "#fff1d6",
            title: { size: 2.8, weight: 900, stretch: 80 },

            draw(id) {
                const pipe = (x, top, w) =>
                    `<rect x="${x}" y="${top}" width="${w}" height="${222 - top}" fill="#2f8a47"/>` +
                    `<rect x="${x + 4}" y="${top}" width="5" height="${222 - top}" fill="#55b86a"/>` +
                    `<rect x="${x + w - 7}" y="${top}" width="7" height="${222 - top}" fill="#226a37"/>` +
                    `<rect x="${x - 4}" y="${top - 12}" width="${w + 8}" height="13" fill="#2f8a47" stroke="#20264a" stroke-width="2"/>` +
                    `<rect x="${x}" y="${top - 10}" width="5" height="9" fill="#55b86a"/>`;

                return `<defs><linearGradient id="${id("dusk")}" x1="0" y1="0" x2="0" y2="1">` +
                    `<stop offset="0" stop-color="#ffdb94"/><stop offset="1" stop-color="#ff8a5c"/>` +
                    `</linearGradient></defs>` +
                    `<rect width="${W}" height="${H}" fill="url(#${id("dusk")})"/>` +
                    `<circle cx="128" cy="150" r="40" fill="#fff0c2" opacity=".55"/>` +
                    `<path d="M0,206 q30,-26 60,-6 q34,-30 70,-4 q24,-14 46,0 V222 H0Z" fill="#f27a55" opacity=".55"/>` +
                    pipe(16, 168, 28) +
                    pipe(130, 186, 28) +
                    `<rect y="218" width="${W}" height="6" fill="#8fcf52"/>` +
                    `<rect y="224" width="${W}" height="16" fill="#6e4a2c"/>` +
                    `<path d="M6,172 Q36,118 64,128" fill="none" stroke="#fff7e6" stroke-width="3" ` +
                    `stroke-dasharray="0.1 7" stroke-linecap="round"/>` +
                    `<g stroke="#20264a" stroke-width="2.5" stroke-linejoin="round">` +
                    `<ellipse cx="90" cy="128" rx="22" ry="18" fill="#ffd23f"/>` +
                    `<ellipse cx="94" cy="137" rx="12" ry="7" fill="#fff0a6" stroke="none"/>` +
                    `<ellipse cx="78" cy="131" rx="10" ry="6.5" fill="#f4b41a" transform="rotate(-20 78 131)"/>` +
                    `<circle cx="100" cy="119" r="6.5" fill="#fff"/>` +
                    `<polygon points="108,126 123,130 108,135" fill="#ff7a1a"/>` +
                    `</g>` +
                    `<circle cx="102" cy="119" r="2.6" fill="#20264a"/>`;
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
