// Launch Sizes: one frame to every launch, store and social size.
// Plain JS, no build step.

var PRESETS = [
  // id, group, name, w, h, free, safe [top, right, bottom, left]
  ["ig-post", "Social", "Instagram post (4:5)", 1080, 1350, true, null],
  ["ig-square", "Social", "Instagram square", 1080, 1080, true, null],
  ["x-post", "Social", "X post image", 1600, 900, true, null],
  ["li-post", "Social", "LinkedIn post", 1200, 627, true, null],
  ["og", "Social", "Link preview (Open Graph)", 1200, 630, true, null],
  ["pin", "Social", "Pinterest pin", 1000, 1500, true, null],
  ["dribbble", "Social", "Dribbble shot", 1600, 1200, false, null],
  ["fb-post", "Social", "Facebook post", 1200, 630, false, null],

  ["ig-story", "Vertical video", "Instagram Story", 1080, 1920, true, [250, 60, 250, 60]],
  ["ig-reel", "Vertical video", "Instagram Reel cover", 1080, 1920, false, [250, 140, 420, 60]],
  ["tiktok", "Vertical video", "TikTok", 1080, 1920, false, [160, 150, 480, 60]],
  ["yt-short", "Vertical video", "YouTube Short", 1080, 1920, false, [200, 190, 400, 60]],

  ["ph-thumb", "Product Hunt", "Product Hunt thumbnail", 240, 240, false, [16, 16, 16, 16]],
  ["ph-gallery", "Product Hunt", "Product Hunt gallery", 1270, 760, false, null],
  ["ph-social", "Product Hunt", "Launch day social card", 1200, 675, false, null],

  ["as-69", "App stores", "App Store iPhone 6.9\"", 1320, 2868, false, null],
  ["as-65", "App stores", "App Store iPhone 6.5\"", 1284, 2778, false, null],
  ["as-ipad", "App stores", "App Store iPad 13\"", 2064, 2752, false, null],
  ["gp-feature", "App stores", "Google Play feature graphic", 1024, 500, false, null],
  ["gp-phone", "App stores", "Google Play phone screenshot", 1080, 1920, false, null],

  ["yt-thumb", "Headers & covers", "YouTube thumbnail", 1280, 720, false, null],
  ["yt-banner", "Headers & covers", "YouTube channel banner", 2560, 1440, false, [509, 507, 508, 507]],
  ["x-header", "Headers & covers", "X header", 1500, 500, false, [60, 60, 80, 60]],
  ["li-banner", "Headers & covers", "LinkedIn profile banner", 1584, 396, false, [40, 40, 60, 400]],
  ["li-company", "Headers & covers", "LinkedIn company cover", 1128, 191, false, null],
  ["fb-cover", "Headers & covers", "Facebook page cover", 851, 315, false, [2, 105, 2, 105]],
  ["email", "Headers & covers", "Email header", 600, 200, false, null]
];

var FREE_MAX_SIZES = 3;
var GUIDE_NAME = "Safe zone guide (hidden on export)";
var lastRun = [];

function presetById(id) {
  for (var i = 0; i < PRESETS.length; i++) if (PRESETS[i][0] === id) return PRESETS[i];
  return null;
}

function sourceFrames() {
  var sel = figma.currentPage.selection;
  var out = [];
  for (var i = 0; i < sel.length; i++) {
    var n = sel[i];
    if (n.type === "FRAME" || n.type === "COMPONENT" || n.type === "INSTANCE" || n.type === "GROUP" || n.type === "SECTION") {
      if (n.type !== "SECTION") out.push(n);
    }
  }
  return out;
}

function postSelection() {
  var frames = sourceFrames();
  figma.ui.postMessage({
    type: "selection",
    count: frames.length,
    names: frames.slice(0, 3).map(function (f) { return f.name + " (" + Math.round(f.width) + "×" + Math.round(f.height) + ")"; })
  });
}

function cloneFills(node) {
  if (!("fills" in node) || node.fills === figma.mixed) return [{ type: "SOLID", color: { r: 1, g: 1, b: 1 } }];
  var f = node.fills;
  if (!f || !f.length) return [{ type: "SOLID", color: { r: 1, g: 1, b: 1 } }];
  return JSON.parse(JSON.stringify(f)).map(function (p) {
    if (p.type === "IMAGE") p.scaleMode = "FILL";
    return p;
  });
}

function addGuide(frame, safe) {
  var g = figma.createFrame();
  g.name = GUIDE_NAME;
  g.resize(frame.width, frame.height);
  g.fills = [];
  g.clipsContent = true;
  var red = [{ type: "SOLID", color: { r: 1, g: 0.23, b: 0.19 }, opacity: 0.22 }];
  var parts = [
    [0, 0, frame.width, safe[0]],
    [0, frame.height - safe[2], frame.width, safe[2]],
    [0, safe[0], safe[3], frame.height - safe[0] - safe[2]],
    [frame.width - safe[1], safe[0], safe[1], frame.height - safe[0] - safe[2]]
  ];
  for (var i = 0; i < parts.length; i++) {
    var p = parts[i];
    if (p[2] <= 0 || p[3] <= 0) continue;
    var r = figma.createRectangle();
    r.name = "Covered by app UI";
    r.x = p[0]; r.y = p[1];
    r.resize(Math.max(1, p[2]), Math.max(1, p[3]));
    r.fills = red;
    g.appendChild(r);
  }
  var box = figma.createRectangle();
  box.name = "Safe area";
  box.x = safe[3]; box.y = safe[0];
  box.resize(Math.max(1, frame.width - safe[1] - safe[3]), Math.max(1, frame.height - safe[0] - safe[2]));
  box.fills = [];
  box.strokes = [{ type: "SOLID", color: { r: 1, g: 0.23, b: 0.19 } }];
  box.dashPattern = [12, 8];
  box.strokeWeight = Math.max(2, Math.round(frame.width / 540));
  g.appendChild(box);
  frame.appendChild(g);
  g.x = 0; g.y = 0;
  g.locked = true;
}

function makeSize(src, preset, mode, guides) {
  var w = preset[3], h = preset[4];
  var safe = preset[6] || [0, 0, 0, 0];
  var out = figma.createFrame();
  out.name = src.name + " / " + preset[2] + " " + w + "×" + h;
  out.resize(w, h);
  out.fills = cloneFills(src);
  out.clipsContent = true;

  var c = src.clone();
  var boxW = w, boxH = h, boxX = 0, boxY = 0;
  if (mode === "contain") {
    boxW = w - safe[1] - safe[3];
    boxH = h - safe[0] - safe[2];
    boxX = safe[3]; boxY = safe[0];
  }
  var s = mode === "cover"
    ? Math.max(w / src.width, h / src.height)
    : Math.min(boxW / src.width, boxH / src.height);
  if (mode === "contain" && "fills" in c && c.type !== "GROUP") c.fills = [];
  if (Math.abs(s - 1) > 0.0001) c.rescale(Math.max(0.01, s));
  out.appendChild(c);
  c.x = Math.round(boxX + (boxW - c.width) / 2);
  c.y = Math.round(boxY + (boxH - c.height) / 2);
  if ("constraints" in c) c.constraints = { horizontal: "SCALE", vertical: "SCALE" };

  if (guides && preset[6]) addGuide(out, preset[6]);
  return out;
}

function generate(msg) {
  var frames = sourceFrames();
  if (!frames.length) {
    figma.notify("Select a frame first");
    return;
  }
  var pro = !!msg.pro;
  var ids = msg.presets || [];
  var presets = [];
  for (var i = 0; i < ids.length; i++) {
    var p = presetById(ids[i]);
    if (p && (pro || p[5])) presets.push(p);
  }
  if (!pro) {
    frames = frames.slice(0, 1);
    presets = presets.slice(0, FREE_MAX_SIZES);
  }
  if (!presets.length) {
    figma.notify("Pick at least one size");
    return;
  }
  var mode = pro ? msg.mode : "contain";
  var guides = pro && msg.guides;

  var created = [];
  var gap = 120;
  var rowBottom = -Infinity;
  for (var f = 0; f < frames.length; f++) {
    var src = frames[f];
    var bb = src.absoluteBoundingBox || { x: src.x, y: src.y, width: src.width, height: src.height };
    var x = bb.x + bb.width + 200;
    var y = Math.max(bb.y, rowBottom + gap);
    for (var k = 0; k < presets.length; k++) {
      var out = makeSize(src, presets[k], mode, guides);
      figma.currentPage.appendChild(out);
      out.x = x; out.y = y;
      x += out.width + gap;
      rowBottom = Math.max(rowBottom, y + out.height);
      created.push(out);
    }
  }
  lastRun = created.map(function (n) { return n.id; });
  figma.currentPage.selection = created;
  figma.viewport.scrollAndZoomIntoView(created);
  figma.notify("Made " + created.length + " size" + (created.length === 1 ? "" : "s"));
  figma.ui.postMessage({ type: "generated", count: created.length });
}

async function exportZip(msg) {
  var nodes = figma.currentPage.selection.filter(function (n) { return "exportAsync" in n; });
  if (!nodes.length) {
    var fromRun = [];
    for (var i = 0; i < lastRun.length; i++) {
      var n = await figma.getNodeByIdAsync(lastRun[i]);
      if (n && !n.removed) fromRun.push(n);
    }
    nodes = fromRun;
  }
  if (!nodes.length) {
    figma.notify("Select the frames to export");
    figma.ui.postMessage({ type: "export-done", files: [] });
    return;
  }
  var fmt = msg.format === "JPG" ? "JPG" : "PNG";
  var scale = msg.scale || 1;
  var files = [];
  var used = {};
  for (var j = 0; j < nodes.length; j++) {
    var node = nodes[j];
    var hidden = [];
    if ("findAll" in node) {
      var gs = node.findAll(function (c) { return c.name === GUIDE_NAME && c.visible; });
      for (var g = 0; g < gs.length; g++) { gs[g].visible = false; hidden.push(gs[g]); }
    }
    figma.ui.postMessage({ type: "export-progress", done: j, total: nodes.length });
    var bytes = await node.exportAsync({ format: fmt, constraint: { type: "SCALE", value: scale } });
    for (var h = 0; h < hidden.length; h++) hidden[h].visible = true;
    var base = node.name.replace(/[\\/:*?"<>|]+/g, "-").replace(/\s+/g, " ").trim() || "frame";
    var name = base;
    var c2 = 2;
    while (used[name]) name = base + " " + c2++;
    used[name] = true;
    files.push({ name: name + "." + fmt.toLowerCase(), bytes: bytes });
  }
  figma.ui.postMessage({ type: "export-done", files: files });
}

figma.showUI(__html__, { width: 340, height: 600, themeColors: true });

figma.on("selectionchange", postSelection);

figma.ui.onmessage = async function (msg) {
  if (msg.type === "ready") {
    var lic = await figma.clientStorage.getAsync("license");
    figma.ui.postMessage({
      type: "init",
      license: lic || null,
      presets: PRESETS.map(function (p) { return { id: p[0], group: p[1], name: p[2], w: p[3], h: p[4], free: p[5], safe: !!p[6] }; }),
      freeMax: FREE_MAX_SIZES
    });
    postSelection();
  } else if (msg.type === "save-license") {
    await figma.clientStorage.setAsync("license", msg.license);
  } else if (msg.type === "clear-license") {
    await figma.clientStorage.deleteAsync("license");
  } else if (msg.type === "generate") {
    try { generate(msg); } catch (e) { figma.notify("Couldn't make sizes: " + e.message, { error: true }); }
  } else if (msg.type === "export") {
    try { await exportZip(msg); } catch (e) {
      figma.notify("Export failed: " + e.message, { error: true });
      figma.ui.postMessage({ type: "export-done", files: [] });
    }
  } else if (msg.type === "open") {
    figma.openExternal(msg.url);
  } else if (msg.type === "notify") {
    figma.notify(msg.text);
  } else if (msg.type === "resize") {
    figma.ui.resize(340, msg.height);
  }
};
