// AE-Bridge Core ExtendScript Library for Adobe After Effects 2025
// Builds editable 3D Parallax, Kinetic Typography, SFX & Audio timelines from JSON spec

function applyEasyEase(prop, influence) {
    var inf = influence !== undefined ? influence : 45;
    if (prop.numKeys > 0) {
        var easeIn = new KeyframeEase(0, inf);
        var easeOut = new KeyframeEase(0, inf);
        for (var k = 1; k <= prop.numKeys; k++) {
            try {
                prop.setInterpolationTypeAtKey(k, KeyframeInterpolationType.BEZIER, KeyframeInterpolationType.BEZIER);
                prop.setTemporalEaseAtKey(k, [easeIn], [easeOut]);
            } catch (e) {}
        }
    }
}

function fitLayerToComp(layer, comp, extraScale) {
    if (!layer.source || !layer.source.width) return;
    var scaleX = (comp.width / layer.source.width) * 100 * extraScale;
    var scaleY = (comp.height / layer.source.height) * 100 * extraScale;
    var s = Math.max(scaleX, scaleY);
    layer.property("Transform").property("Scale").setValue([s, s, s]);
}

function buildProjectFromSpec(specPath) {
    var f = new File(specPath);
    if (!f.exists) {
        alert("AE-Bridge Error: Spec file not found: " + specPath);
        return;
    }
    f.open("r");
    var raw = f.read();
    f.close();

    // Parse JSON safely in ExtendScript
    var spec = eval("(" + raw + ")");

    app.beginUndoGroup("AE-Bridge Build: " + spec.projectName);

    // Create or clear project
    if (!app.project) app.newProject();

    var compW = spec.width || 1920;
    var compH = spec.height || 1080;
    var fps = spec.fps || 30;
    var duration = spec.duration || 10;

    var comp = app.project.items.addComp(spec.compName || spec.projectName, compW, compH, 1.0, duration, fps);
    comp.motionBlur = true;

    // Import helper
    var assetFolder = app.project.items.addFolder("01_AI_Assets");
    var audioFolder = app.project.items.addFolder("02_Audio_SFX");

    function importMedia(filePath, folder) {
        var mf = new File(filePath);
        if (!mf.exists) return null;
        var io = new ImportOptions(mf);
        var item = app.project.importFile(io);
        if (folder) item.parentFolder = folder;
        return item;
    }

    // 1. Add Camera + 3D Null Controller (locked geometry for exact 2.5D alignment)
    var cam = comp.layers.addCamera("Main_3D_Camera", [compW / 2, compH / 2]);
    cam.property("Camera Options").property("Zoom").setValue(1800);
    cam.property("Transform").property("Point of Interest").setValue([compW / 2, compH / 2, 0]);
    cam.property("Transform").property("Position").setValue([compW / 2, compH / 2, -1800]);
    var camNull = comp.layers.addNull();
    camNull.name = "Camera_Rig_Null";
    camNull.threeDLayer = true;
    camNull.property("Transform").property("Position").setValue([compW / 2, compH / 2, 0]);
    cam.parent = camNull;

    // 2. Build Scenes
    if (spec.scenes && spec.scenes.length > 0) {
        for (var i = 0; i < spec.scenes.length; i++) {
            var sc = spec.scenes[i];
            var st = sc.start || 0;
            var en = sc.end || duration;

            // Background Layer (3D pushed back at Z = +300 for balanced parallax)
            if (sc.bgPath) {
                var bgItem = importMedia(sc.bgPath, assetFolder);
                if (bgItem) {
                    var bgLayer = comp.layers.add(bgItem);
                    bgLayer.name = "Scene_" + (i + 1) + "_BG";
                    bgLayer.threeDLayer = true;
                    bgLayer.motionBlur = true;
                    bgLayer.startTime = st;
                    bgLayer.inPoint = st;
                    bgLayer.outPoint = en;
                    bgLayer.property("Transform").property("Position").setValue([compW / 2, compH / 2, 300]);
                    fitLayerToComp(bgLayer, comp, 1.31);

                    // Crisp 0.2s fade in/out matching foreground
                    var op = bgLayer.property("Transform").property("Opacity");
                    op.setValueAtTime(st, 0);
                    op.setValueAtTime(Math.min(st + 0.2, en), 100);
                    if (en < duration) {
                        op.setValueAtTime(Math.max(en - 0.2, st), 100);
                        op.setValueAtTime(en, 0);
                    }
                }
            }

            // Foreground Cutout Layer (rembg PNG at Z = 0 for balanced 2.5D depth separation!)
            if (sc.fgPath) {
                var fgItem = importMedia(sc.fgPath, assetFolder);
                if (fgItem) {
                    var fgLayer = comp.layers.add(fgItem);
                    fgLayer.name = "Scene_" + (i + 1) + "_Cutout_FG";
                    fgLayer.threeDLayer = true;
                    fgLayer.motionBlur = true;
                    fgLayer.startTime = st;
                    fgLayer.inPoint = st;
                    fgLayer.outPoint = en;
                    fgLayer.property("Transform").property("Position").setValue([compW / 2, compH / 2, 0]);
                    fitLayerToComp(fgLayer, comp, 1.12);

                    var fgOp = fgLayer.property("Transform").property("Opacity");
                    fgOp.setValueAtTime(st, 0);
                    fgOp.setValueAtTime(Math.min(st + 0.2, en), 100);
                    if (en < duration) {
                        fgOp.setValueAtTime(Math.max(en - 0.2, st), 100);
                        fgOp.setValueAtTime(en, 0);
                    }
                }
            }

            // Camera push-in per scene (1 frame before end so cuts never overwrite/stall)
            var camPos = camNull.property("Transform").property("Position");
            var zStart = sc.camZStart !== undefined ? sc.camZStart : 0;
            var zEnd = sc.camZEnd !== undefined ? sc.camZEnd : -160;
            var enSafe = (i < spec.scenes.length - 1) ? Math.max(st + 0.05, en - (1.0 / fps)) : en;
            camPos.setValueAtTime(st, [compW / 2, compH / 2, zStart]);
            camPos.setValueAtTime(enSafe, [compW / 2, compH / 2, zEnd]);
        }
        applyEasyEase(camNull.property("Transform").property("Position"), 35);
    }

    // 3. Add Audio & SFX tracks
    if (spec.audio && spec.audio.length > 0) {
        for (var a = 0; a < spec.audio.length; a++) {
            var au = spec.audio[a];
            var auItem = importMedia(au.path, audioFolder);
            if (auItem) {
                var auLayer = comp.layers.add(auItem);
                auLayer.name = au.name || ("Audio_" + (a + 1));
                auLayer.startTime = au.start || 0;
                if (au.volumeDb !== undefined) {
                    auLayer.property("Audio").property("Audio Levels").setValue([au.volumeDb, au.volumeDb]);
                }
            }
        }
    }

    // 3.5 Add Bottom Dark Scrim + Warm Golden Halation Overlays for readability & film look
    if (spec.addScrim) {
        var scrim = comp.layers.addSolid([0.04, 0.02, 0.01], "Text_Readability_Scrim", compW, Math.round(compH * 0.45), 1.0, duration);
        scrim.property("Transform").property("Position").setValue([compW / 2, compH * 0.80]);
        scrim.property("Transform").property("Opacity").setValue(62);
    }
    if (spec.addWarmGlow) {
        var glowSolid = comp.layers.addSolid([1.0, 0.72, 0.32], "Golden_Hour_Halation", compW, compH, 1.0, duration);
        glowSolid.blendingMode = BlendingMode.SCREEN;
        glowSolid.property("Transform").property("Opacity").setValue(18);
    }

    // 4. Add Animated Subtitles / Killshot Mixed-Font Kinetic Text Layers
    if (spec.captions && spec.captions.length > 0) {
        for (var c = 0; c < spec.captions.length; c++) {
            var cap = spec.captions[c];
            var txtLayer = comp.layers.addText(cap.text);
            txtLayer.name = "Lyric_" + (c + 1) + "_" + cap.text;
            txtLayer.inPoint = cap.start;
            txtLayer.outPoint = cap.end;
            txtLayer.motionBlur = true;

            var txtProp = txtLayer.property("Source Text");
            var txtDoc = txtProp.value;
            txtDoc.font = cap.font || "Poppins-ExtraBold";
            txtDoc.fontSize = cap.fontSize || 88;
            if (cap.hollow) {
                txtDoc.applyFill = false;
                txtDoc.applyStroke = true;
                txtDoc.strokeColor = cap.color || [1, 0.96, 0.90];
                txtDoc.strokeWidth = 4;
            } else {
                txtDoc.applyFill = true;
                txtDoc.fillColor = cap.color || [1, 0.96, 0.90];
                txtDoc.applyStroke = true;
                txtDoc.strokeColor = [0.05, 0.02, 0.01];
                txtDoc.strokeWidth = 3;
            }
            txtDoc.justification = ParagraphJustification.CENTER_JUSTIFY;
            txtProp.setValue(txtDoc);

            var posY = cap.y !== undefined ? cap.y : (compH * 0.80);
            txtLayer.property("Transform").property("Position").setValue([compW / 2, posY]);

            // Snappy Killshot pop-in scale animation (75% -> 106% -> 100%)
            var scProp = txtLayer.property("Transform").property("Scale");
            scProp.setValueAtTime(cap.start, [75, 75]);
            scProp.setValueAtTime(Math.min(cap.start + 0.12, cap.end), [106, 106]);
            scProp.setValueAtTime(Math.min(cap.start + 0.24, cap.end), [100, 100]);
            applyEasyEase(scProp, 40);

            // Clean opacity fade-in / fade-out
            var tOp = txtLayer.property("Transform").property("Opacity");
            tOp.setValueAtTime(cap.start, 0);
            tOp.setValueAtTime(Math.min(cap.start + 0.08, cap.end), 100);
            tOp.setValueAtTime(Math.max(cap.end - 0.14, cap.start), 100);
            tOp.setValueAtTime(cap.end, 0);
        }
    }

    // 5. Save .aep Project File
    if (spec.outputAep) {
        var outFile = new File(spec.outputAep);
        if (!outFile.parent.exists) outFile.parent.create();
        app.project.save(outFile);
    }

    comp.openInViewer();
    app.endUndoGroup();
}
