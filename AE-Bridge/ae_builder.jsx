// AE-Bridge v2 Core ExtendScript Library for Adobe After Effects 2025
// Pro Motion Engine: 2.5D Z-Depth Parallax, Rack-Focus Blur, Light-Burn & Whip-Zoom Transitions,
// Audio-Reactive Beat Pulses, Vector Trim-Path Shapes, Glow, Drop Shadow, and .ffx Preset Loader.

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

function tryApplyPreset(layer, presetPath) {
    if (!presetPath) return;
    try {
        var pf = new File(presetPath);
        if (pf.exists) layer.applyPreset(pf);
    } catch (e) {}
}

function addSafeEffect(layer, matchName) {
    try {
        return layer.property("Effects").addProperty(matchName);
    } catch (e) {
        return null;
    }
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

    var spec = eval("(" + raw + ")");
    app.beginUndoGroup("AE-Bridge v2 Build: " + spec.projectName);
    if (!app.project) app.newProject();

    var compW = spec.width || 1920;
    var compH = spec.height || 1080;
    var fps = spec.fps || 30;
    var duration = spec.duration || 10;

    var comp = app.project.items.addComp(spec.compName || spec.projectName, compW, compH, 1.0, duration, fps);
    comp.motionBlur = true;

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

    // 1. Locked 3D Camera + Null Controller
    var cam = comp.layers.addCamera("Main_3D_Camera", [compW / 2, compH / 2]);
    cam.property("Camera Options").property("Zoom").setValue(1800);
    cam.property("Transform").property("Point of Interest").setValue([compW / 2, compH / 2, 0]);
    cam.property("Transform").property("Position").setValue([compW / 2, compH / 2, -1800]);
    var camNull = comp.layers.addNull();
    camNull.name = "Camera_Rig_Null";
    camNull.threeDLayer = true;
    camNull.property("Transform").property("Position").setValue([compW / 2, compH / 2, 0]);
    cam.parent = camNull;

    // Optional subtle handheld wiggle on Camera Null
    if (spec.handheldWiggle) {
        try {
            camNull.property("Transform").property("Position").expression = "wiggle(1.5, 6);";
        } catch (e) {}
    }

    var lightBurnTimes = [];
    var whipZoomTimes = [];
    var sceneFgLayers = [];

    // 2. Build Scenes (2.5D Depth, Rack-Focus Blur, Transitions, .ffx Presets)
    if (spec.scenes && spec.scenes.length > 0) {
        for (var i = 0; i < spec.scenes.length; i++) {
            var sc = spec.scenes[i];
            var st = sc.start || 0;
            var en = sc.end || duration;

            if (sc.transition === "light_burn" && i > 0) lightBurnTimes.push(st);
            if (sc.transition === "whip_zoom" && i > 0) whipZoomTimes.push(st);

            // Background Layer at Z = +300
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

                    // Optional Rack-Focus / Shallow DOF Blur on BG
                    if (sc.bgBlur && sc.bgBlur > 0) {
                        var blurFx = addSafeEffect(bgLayer, "ADBE Gaussian Blur 2");
                        if (blurFx) {
                            try {
                                blurFx.property("Blurriness").setValue(sc.bgBlur);
                            } catch (e) {}
                        }
                    }
                    if (sc.bgPreset) tryApplyPreset(bgLayer, sc.bgPreset);

                    var op = bgLayer.property("Transform").property("Opacity");
                    if (sc.hardCut) {
                        op.setValue(100);
                    } else {
                        op.setValueAtTime(st, 0);
                        op.setValueAtTime(Math.min(st + 0.2, en), 100);
                        if (en < duration) {
                            op.setValueAtTime(Math.max(en - 0.2, st), 100);
                            op.setValueAtTime(en, 0);
                        }
                    }
                }
            }

            // Foreground Cutout Layer at Z = 0
            var fgLayerRef = null;
            if (sc.fgPath) {
                var fgItem = importMedia(sc.fgPath, assetFolder);
                if (fgItem) {
                    var fgLayer = comp.layers.add(fgItem);
                    fgLayerRef = fgLayer;
                    fgLayer.name = "Scene_" + (i + 1) + "_Cutout_FG";
                    fgLayer.threeDLayer = true;
                    fgLayer.motionBlur = true;
                    fgLayer.startTime = st;
                    fgLayer.inPoint = st;
                    fgLayer.outPoint = en;
                    fgLayer.property("Transform").property("Position").setValue([compW / 2, compH / 2, 0]);
                    fitLayerToComp(fgLayer, comp, 1.12);

                    if (sc.fgShadow) {
                        var ds = addSafeEffect(fgLayer, "ADBE Drop Shadow");
                        if (ds) {
                            try {
                                ds.property("Opacity").setValue(140);
                                ds.property("Distance").setValue(18);
                                ds.property("Softness").setValue(35);
                            } catch (e) {}
                        }
                    }
                    if (sc.fgPreset) tryApplyPreset(fgLayer, sc.fgPreset);

                    var fgOp = fgLayer.property("Transform").property("Opacity");
                    if (sc.hardCut) {
                        fgOp.setValue(100);
                    } else {
                        fgOp.setValueAtTime(st, 0);
                        fgOp.setValueAtTime(Math.min(st + 0.2, en), 100);
                        if (en < duration) {
                            fgOp.setValueAtTime(Math.max(en - 0.2, st), 100);
                            fgOp.setValueAtTime(en, 0);
                        }
                    }
                }
            }

            // Camera push-in per scene (1 frame safe boundary)
            var camPos = camNull.property("Transform").property("Position");
            var zStart = sc.camZStart !== undefined ? sc.camZStart : 0;
            var zEnd = sc.camZEnd !== undefined ? sc.camZEnd : -160;
            var enSafe = (i < spec.scenes.length - 1) ? Math.max(st + 0.05, en - (1.0 / fps)) : en;
            camPos.setValueAtTime(st, [compW / 2, compH / 2, zStart]);
            camPos.setValueAtTime(enSafe, [compW / 2, compH / 2, zEnd]);
            sceneFgLayers.push({ start: st, end: en, fg: fgLayerRef });
        }
        applyEasyEase(camNull.property("Transform").property("Position"), 35);
    }

    // 3. Audio & SFX Tracks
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

    // 4. Adjustment Layer: Audio-Reactive Beat Pulses + Whip-Zoom Optics Compensation
    if ((spec.beatPulses && spec.beatPulses.length > 0) || whipZoomTimes.length > 0 || spec.cinematicGlow) {
        var fxAdj = comp.layers.addSolid([1, 1, 1], "Pro_FX_Adjustment", compW, compH, 1.0, duration);
        fxAdj.adjustmentLayer = true;

        if (spec.beatPulses && spec.beatPulses.length > 0) {
            var trFx = addSafeEffect(fxAdj, "ADBE Geometry2"); // Transform effect
            if (trFx) {
                try {
                    var scFx = trFx.property("Scale Height");
                    var scW = trFx.property("Scale Width");
                    var pulseAmp = spec.beatPulseScale !== undefined ? spec.beatPulseScale : 103.5;
                    for (var b = 0; b < spec.beatPulses.length; b++) {
                        var bt = spec.beatPulses[b];
                        if (bt >= 0 && bt < duration - 0.2) {
                            scFx.setValueAtTime(bt, 100);
                            scFx.setValueAtTime(bt + 0.04, pulseAmp);
                            scFx.setValueAtTime(bt + 0.16, 100);
                            scW.setValueAtTime(bt, 100);
                            scW.setValueAtTime(bt + 0.04, pulseAmp);
                            scW.setValueAtTime(bt + 0.16, 100);
                        }
                    }
                    applyEasyEase(scFx, 40);
                    applyEasyEase(scW, 40);
                } catch (e) {}
            }
        }

        // Marvel/Sajan Bass-Shake Impacts on heavy drops
        if (spec.bassShakes && spec.bassShakes.length > 0) {
            var shFx = addSafeEffect(fxAdj, "ADBE Geometry2");
            if (shFx) {
                try {
                    var posFx = shFx.property("Position");
                    var rotFx = shFx.property("Rotation");
                    var cx = compW / 2;
                    var cy = compH / 2;
                    for (var bs = 0; bs < spec.bassShakes.length; bs++) {
                        var stB = spec.bassShakes[bs];
                        if (stB >= 0 && stB < duration - 0.25) {
                            posFx.setValueAtTime(stB, [cx, cy]);
                            posFx.setValueAtTime(stB + 0.03, [cx - 26, cy + 22]);
                            posFx.setValueAtTime(stB + 0.07, [cx + 22, cy - 18]);
                            posFx.setValueAtTime(stB + 0.11, [cx - 12, cy + 10]);
                            posFx.setValueAtTime(stB + 0.16, [cx + 6, cy - 5]);
                            posFx.setValueAtTime(stB + 0.22, [cx, cy]);

                            rotFx.setValueAtTime(stB, 0);
                            rotFx.setValueAtTime(stB + 0.03, -1.8);
                            rotFx.setValueAtTime(stB + 0.08, 1.4);
                            rotFx.setValueAtTime(stB + 0.14, -0.6);
                            rotFx.setValueAtTime(stB + 0.22, 0);
                        }
                    }
                } catch (e) {}
            }
        }

        if (whipZoomTimes.length > 0) {
            var optFx = addSafeEffect(fxAdj, "ADBE Optics Compensation");
            if (optFx) {
                try {
                    optFx.property("Reverse Lens Distortion").setValue(true);
                    var fov = optFx.property("Field Of View");
                    for (var w = 0; w < whipZoomTimes.length; w++) {
                        var wt = whipZoomTimes[w];
                        fov.setValueAtTime(Math.max(0, wt - 0.18), 0);
                        fov.setValueAtTime(wt, 65);
                        fov.setValueAtTime(Math.min(duration, wt + 0.18), 0);
                    }
                    applyEasyEase(fov, 50);
                } catch (e) {}
            }
        }

        if (spec.cinematicGlow) {
            var glFx = addSafeEffect(fxAdj, "ADBE Glo2");
            if (glFx) {
                try {
                    glFx.property("Glow Threshold").setValue(spec.glowThreshold !== undefined ? spec.glowThreshold : 85);
                    glFx.property("Glow Radius").setValue(spec.glowRadius !== undefined ? spec.glowRadius : 40);
                    glFx.property("Glow Intensity").setValue(spec.glowIntensity !== undefined ? spec.glowIntensity : 0.28);
                } catch (e) {}
            }
        }
    }

    // 5. Warm Golden-White Light-Burn + Hard Impact Flashes (Marvel/Sajan Style)
    if (lightBurnTimes.length > 0) {
        var burnSolid = comp.layers.addSolid([1.0, 0.90, 0.72], "Light_Burn_Transitions", compW, compH, 1.0, duration);
        burnSolid.blendingMode = BlendingMode.SCREEN;
        var bOp = burnSolid.property("Transform").property("Opacity");
        bOp.setValueAtTime(0, 0);
        for (var lb = 0; lb < lightBurnTimes.length; lb++) {
            var lt = lightBurnTimes[lb];
            bOp.setValueAtTime(Math.max(0.01, lt - 0.18), 0);
            bOp.setValueAtTime(lt, 85);
            bOp.setValueAtTime(Math.min(duration, lt + 0.22), 0);
        }
        applyEasyEase(bOp, 45);
    }

    if (spec.impactFlashes && spec.impactFlashes.length > 0) {
        var flashSolid = comp.layers.addSolid([1.0, 0.96, 0.92], "Impact_Flashes", compW, compH, 1.0, duration);
        flashSolid.blendingMode = BlendingMode.SCREEN;
        var fOp = flashSolid.property("Transform").property("Opacity");
        fOp.setValueAtTime(0, 0);
        for (var fl = 0; fl < spec.impactFlashes.length; fl++) {
            var ft = spec.impactFlashes[fl];
            fOp.setValueAtTime(Math.max(0.01, ft - 0.03), 0);
            fOp.setValueAtTime(ft, 82);
            fOp.setValueAtTime(Math.min(duration, ft + 0.12), 0);
        }
    }

    // 6. Readability Scrim & Warm Halation Overlays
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

    // 6.5 Video Overlays (Film Grain, Light Leaks, Dust Bokeh — auto-looped)
    if (spec.overlays && spec.overlays.length > 0) {
        for (var ov = 0; ov < spec.overlays.length; ov++) {
            var ovSpec = spec.overlays[ov];
            var ovItem = importMedia(ovSpec.path, assetFolder);
            if (ovItem) {
                try { ovItem.mainSource.loop = 100; } catch (e) {}
                var ovLayer = comp.layers.add(ovItem);
                ovLayer.name = ovSpec.name || ("Overlay_" + (ov + 1));
                ovLayer.startTime = ovSpec.start || 0;
                ovLayer.inPoint = ovSpec.start || 0;
                ovLayer.outPoint = ovSpec.end || duration;
                fitLayerToComp(ovLayer, comp, 1.02);
                ovLayer.blendingMode = (ovSpec.blend === "overlay") ? BlendingMode.OVERLAY : BlendingMode.SCREEN;
                ovLayer.property("Transform").property("Opacity").setValue(ovSpec.opacity !== undefined ? ovSpec.opacity : 45);
            }
        }
    }

    // 7. Animated Vector Accent Shapes (Trim Paths)
    if (spec.shapes && spec.shapes.length > 0) {
        for (var s = 0; s < spec.shapes.length; s++) {
            var sh = spec.shapes[s];
            var shapeLayer = comp.layers.addShape();
            shapeLayer.name = sh.name || ("Accent_Line_" + (s + 1));
            shapeLayer.inPoint = sh.start || 0;
            shapeLayer.outPoint = sh.end || duration;

            var contents = shapeLayer.property("Contents");
            var grp = contents.addProperty("ADBE Vector Group");
            var rect = grp.property("Contents").addProperty("ADBE Vector Shape - Rect");
            rect.property("Size").setValue([sh.width || 420, sh.height || 6]);
            var fill = grp.property("Contents").addProperty("ADBE Vector Graphic - Fill");
            var fCol = sh.color || [1.0, 0.84, 0.52];
            fill.property("Color").setValue([fCol[0], fCol[1], fCol[2], 1.0]);

            shapeLayer.property("Transform").property("Position").setValue([sh.x || compW / 2, sh.y || compH * 0.72]);
            var shSc = shapeLayer.property("Transform").property("Scale");
            shSc.setValueAtTime(sh.start || 0, [0, 100]);
            shSc.setValueAtTime(Math.min((sh.start || 0) + 0.35, sh.end || duration), [100, 100]);
            applyEasyEase(shSc, 50);
        }
    }

    // 8. Kinetic Mixed-Font Text Layers + Drop Shadow + Behind-Subject 2.5D Layering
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
            txtDoc.font = cap.font || "Arial-BoldMT";
            txtDoc.fontSize = cap.fontSize || 72;
            if (cap.tracking !== undefined) {
                try { txtDoc.tracking = cap.tracking; } catch (e) {}
            }
            if (cap.hollow) {
                txtDoc.applyFill = false;
                txtDoc.applyStroke = true;
                txtDoc.strokeColor = cap.color || [1, 0.96, 0.90];
                txtDoc.strokeWidth = cap.strokeWidth || 4;
            } else {
                txtDoc.applyFill = true;
                txtDoc.fillColor = cap.color || [1, 0.96, 0.90];
                if (cap.noStroke) {
                    txtDoc.applyStroke = false;
                } else {
                    txtDoc.applyStroke = true;
                    txtDoc.strokeColor = [0.05, 0.02, 0.01];
                    txtDoc.strokeWidth = cap.strokeWidth || 3;
                }
            }
            txtDoc.justification = ParagraphJustification.CENTER_JUSTIFY;
            txtProp.setValue(txtDoc);

            var posX = cap.x !== undefined ? cap.x : (compW / 2);
            var posY = cap.y !== undefined ? cap.y : (compH * 0.80);

            if (cap.behindSubject) {
                txtLayer.threeDLayer = true;
                txtLayer.property("Transform").property("Position").setValue([posX, posY, cap.z !== undefined ? cap.z : 140]);
                for (var si = 0; si < sceneFgLayers.length; si++) {
                    if (sceneFgLayers[si].fg && cap.start >= sceneFgLayers[si].start - 0.1 && cap.start < sceneFgLayers[si].end) {
                        try { txtLayer.moveAfter(sceneFgLayers[si].fg); } catch (e) {}
                        break;
                    }
                }
            } else {
                txtLayer.property("Transform").property("Position").setValue([posX, posY]);
            }

            if (cap.rotation !== undefined) {
                try { txtLayer.property("Transform").property("Rotation").setValue(cap.rotation); } catch (e) {}
            }

            var scProp = txtLayer.property("Transform").property("Scale");
            var sBase = cap.behindSubject ? 114 : 100;
            var sStart = Math.round(sBase * 0.78);
            var sPeak = Math.round(sBase * 1.06);
            if (cap.behindSubject) {
                scProp.setValueAtTime(cap.start, [sStart, sStart, sStart]);
                scProp.setValueAtTime(Math.min(cap.start + 0.14, cap.end), [sPeak, sPeak, sPeak]);
                scProp.setValueAtTime(Math.min(cap.start + 0.28, cap.end), [sBase, sBase, sBase]);
            } else {
                scProp.setValueAtTime(cap.start, [75, 75]);
                scProp.setValueAtTime(Math.min(cap.start + 0.12, cap.end), [106, 106]);
                scProp.setValueAtTime(Math.min(cap.start + 0.24, cap.end), [100, 100]);
            }
            applyEasyEase(scProp, 40);

            var maxOp = cap.opacity !== undefined ? cap.opacity : 100;
            var tOp = txtLayer.property("Transform").property("Opacity");
            tOp.setValueAtTime(cap.start, 0);
            tOp.setValueAtTime(Math.min(cap.start + 0.08, cap.end), maxOp);
            tOp.setValueAtTime(Math.max(cap.end - 0.14, cap.start), maxOp);
            tOp.setValueAtTime(cap.end, 0);

            if (cap.shadow) {
                var tds = addSafeEffect(txtLayer, "ADBE Drop Shadow");
                if (tds) {
                    try {
                        tds.property("Opacity").setValue(175);
                        tds.property("Distance").setValue(12);
                        tds.property("Softness").setValue(26);
                    } catch (e) {}
                }
            }
            if (cap.preset) tryApplyPreset(txtLayer, cap.preset);
        }
    }

    // 9. Save .aep Project File
    if (spec.outputAep) {
        var outFile = new File(spec.outputAep);
        if (!outFile.parent.exists) outFile.parent.create();
        app.project.save(outFile);
    }

    comp.openInViewer();
    app.endUndoGroup();
}
