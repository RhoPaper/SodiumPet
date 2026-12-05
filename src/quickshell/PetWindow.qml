import QtQuick
import QtQuick.Shapes
import Quickshell
import Quickshell.Io
import Quickshell.Wayland

PanelWindow {
    id: root

    // ---------------------------------------------------------------- 状态
    property var cfg: ({})
    property string mood: "neutral"
    property string forcedMood: ""
    property string flavor: "chemistry"
    property var eventInfo: null
    property double eventNow: Date.now()
    property var bubbleData: ({ text: "", duration: 4000 })
    property string toastText: ""
    property bool petVisible: false
    property bool lastTopmost: true
    property bool connected: false
    property double lastPong: 0

    property int petX: 200
    property int petY: 200
    property int petW: 200
    property int petH: 470
    property int insetX: 0
    property int insetY: 0
    property real petScale: 1
    property int cropL: 0
    property int cropT: 0

    property bool dragMode: false
    property bool dragActive: false
    property bool dragMoved: false
    property real pressX: 0
    property real pressY: 0
    property real pressScreenX: 0
    property real pressScreenY: 0
    property real pressPetX: 0
    property real pressPetY: 0

    property bool motionActive: false
    property int motionFrame: 0
    property string motionName: ""
    property bool bubbleVisible: false
    property bool hintVisible: true
    property bool clickThrough: false

    readonly property int panelW: 440
    readonly property int panelH: 640
    readonly property int petAreaX: 120
    readonly property int petAreaY: 170
    readonly property int idleFrames: 72
    readonly property int idleFps: 6
    readonly property int motionFrames: 20
    readonly property int motionFps: 10

    readonly property string assets: {
        var env = Quickshell.env("SODIUM_PET_ASSETS") || ""
        if (env) return env
        return Qt.resolvedUrl("../../assets").toString().replace(/^file:\/\//, "")
    }
    readonly property string petDir: assets + "/quickshell/pet"
    readonly property string socketPath: {
        var explicit = Quickshell.env("SODIUM_PET_QS_SOCK") || ""
        if (explicit) return explicit
        var runtime = Quickshell.env("XDG_RUNTIME_DIR") || "/tmp"
        return runtime + "/sodiumpet/quickshell.sock"
    }

    function moodFile(m) {
        return "file://" + petDir + "/idle-" + (m || "neutral") + ".png"
    }

    function effectiveMood() {
        return forcedMood !== "" ? forcedMood : mood
    }

    function clampBubbleX(x) {
        var sw = root.screen ? root.screen.width : 1920
        return Math.max(8, Math.min(sw - root.bubbleW - 8, x))
    }

    function showBubble(text, duration) {
        if (!text) return
        bubbleData = { text: String(text), duration: Math.max(1500, Number(duration) || 4000) }
        bubbleVisible = true
        bubbleHideTimer.interval = Math.max(1200, bubbleData.duration - 150)
        bubbleHideTimer.restart()
    }

    function showToast(text) {
        if (!text) return
        toastText = String(text)
        toastTimer.restart()
    }

    function playMotion(name) {
        if (name !== "nod" && name !== "shake") return
        motionName = name
        motionFrame = 0
        motionActive = true
        motionTimer.restart()
        motionEndTimer.interval = Math.round((motionFrames / motionFps) * 1000)
        motionEndTimer.restart()
    }

    function applyConfig(c) {
        var prevTop = root.lastTopmost
        var oldW = petW
        var oldH = petH
        cfg = c || ({})
        petScale = Number(cfg.scale) > 0 ? Number(cfg.scale) : 1
        cropL = Number(cfg.cropLeft) || 0
        cropT = Number(cfg.cropTop) || 0
        var w = Math.max(80, Math.round(200 * petScale - (Number(cfg.cropLeft) || 0) - (Number(cfg.cropRight) || 0)))
        var h = Math.max(80, Math.round(470 * petScale - (Number(cfg.cropTop) || 0) - (Number(cfg.cropBottom) || 0)))
        // 右下角锚定，和原版 applyConfig 一致
        petX += oldW - w
        petY += oldH - h
        petW = w
        petH = h
        clickThrough = !!cfg.clickThrough
        var top = cfg.topmost !== false
        root.lastTopmost = top
        if (prevTop !== top && root.petVisible) {
            // layer-shell 的 layer 只在表面创建时生效，切换置顶需要重建表面
            root.petVisible = false
            layerRebuild.restart()
        }
    }

    function send(obj) {
        if (!sock.connected) return
        sock.write(JSON.stringify(obj) + "\n")
        sock.flush()
    }

    // ---------------------------------------------------------------- 窗口
    visible: petVisible
    color: "transparent"
    anchors { top: true; left: true }
    margins {
        // layer-shell 的 margin 从工作区而不是输出左上角起算，补掉顶部状态栏的 inset
        top: dragMode ? 0 : petY - petAreaY - insetY
        left: dragMode ? 0 : petX - petAreaX - insetX
    }
    implicitWidth: dragMode ? (screen ? screen.width : 1920) : panelW
    implicitHeight: dragMode ? (screen ? screen.height : 1080) : panelH
    exclusiveZone: 0
    WlrLayershell.layer: (cfg.topmost === false) ? WlrLayer.Bottom : WlrLayer.Overlay
    WlrLayershell.namespace: "sodiumpet"
    WlrLayershell.keyboardFocus: WlrKeyboardFocus.None

    mask: Region {
        Region {
            x: root.dragMode ? 0 : root.petAreaX
            y: root.dragMode ? 0 : root.petAreaY
            width: root.dragMode ? (root.screen ? root.screen.width : 1920) : ((root.clickThrough && !root.dragMode) ? 0 : root.petW)
            height: root.dragMode ? (root.screen ? root.screen.height : 1080) : ((root.clickThrough && !root.dragMode) ? 0 : root.petH)
        }
        Region {
            x: root.dragMode ? 0 : root.petAreaX + (root.petW - root.bubbleW) / 2
            y: root.dragMode ? 0 : root.petAreaY - root.bubbleH - 6
            width: (!root.dragMode && root.bubbleVisible && !root.clickThrough) ? root.bubbleW : 0
            height: (!root.dragMode && root.bubbleVisible && !root.clickThrough) ? root.bubbleH + 10 : 0
        }
    }

    // ---------------------------------------------------------------- 桌宠本体
    Item {
        id: petClip
        x: root.dragMode ? root.petX - root.insetX : root.petAreaX
        y: root.dragMode ? root.petY - root.insetY : root.petAreaY
        width: root.petW
        height: root.petH
        clip: true

        AnimatedSprite {
            id: baseSprite
            x: -root.cropL
            y: -root.cropT
            width: 200 * root.petScale
            height: 470 * root.petScale
            smooth: true
            source: root.moodFile(root.effectiveMood())
            frameCount: root.idleFrames
            frameWidth: 200
            frameHeight: 470
            frameRate: root.idleFps
            loops: Animation.Infinite
            running: !root.motionActive
        }

        AnimatedSprite {
            id: motionSprite
            x: -root.cropL
            y: -root.cropT
            width: 200 * root.petScale
            height: 470 * root.petScale
            smooth: true
            visible: root.motionActive
            source: root.motionActive ? ("file://" + root.petDir + "/motion-" + root.motionName + ".png") : ""
            frameCount: root.motionFrames
            frameWidth: 200
            frameHeight: 470
            frameRate: root.motionFps
            loops: 1
            running: root.motionActive
        }

        // 提示
        Rectangle {
            anchors.horizontalCenter: parent.horizontalCenter
            anchors.bottom: parent.bottom
            anchors.bottomMargin: 8
            width: hintText.implicitWidth + 18
            height: 24
            radius: 12
            color: "#66000000"
            opacity: root.hintVisible ? 1 : 0
            Behavior on opacity { NumberAnimation { duration: 300 } }
            Text {
                id: hintText
                anchors.centerIn: parent
                text: "拖动 · 单击摸头 · 右键面板"
                color: "#d8e2f5"
                font.pixelSize: 11
            }
        }

        // 小提示 toast
        Rectangle {
            anchors.horizontalCenter: parent.horizontalCenter
            anchors.bottom: parent.bottom
            anchors.bottomMargin: 42
            width: toastTextItem.implicitWidth + 20
            height: 26
            radius: 13
            color: "#cc161c28"
            border.color: "#35415a"
            visible: opacity > 0
            opacity: root.toastText !== "" ? 1 : 0
            Behavior on opacity { NumberAnimation { duration: 200 } }
            Text {
                id: toastTextItem
                anchors.centerIn: parent
                text: root.toastText
                color: "#ffe58a"
                font.pixelSize: 12
            }
        }

        // 事件（遇水 / 自定义）
        Rectangle {
            visible: root.eventInfo !== null
            anchors.horizontalCenter: parent.horizontalCenter
            y: 96
            width: eventRow.implicitWidth + 24
            height: 38
            radius: 19
            color: "#dd1a2233"
            border.color: "#6b8cc7"
            Row {
                id: eventRow
                anchors.centerIn: parent
                spacing: 8
                Text {
                    text: root.eventInfo && root.eventInfo.icon ? "!" : "💧"
                    font.pixelSize: 17
                }
                Text {
                    text: {
                        if (!root.eventInfo) return ""
                        var label = root.eventInfo.label || (root.eventInfo.type === "custom" ? "待处理" : "快擦干！")
                        var left = Math.max(0, Math.ceil((Number(root.eventInfo.until) - root.eventNow) / 1000))
                        return label + " " + left + "s"
                    }
                    color: "#eaf2ff"
                    font.pixelSize: 13
                }
            }
            MouseArea {
                anchors.fill: parent
                onClicked: {
                    if (!root.eventInfo) return
                    root.send({ t: "eventResolve", id: root.eventInfo.id })
                    root.eventInfo = null
                }
            }
        }
    }

    // 摸头/拖动/右键
    MouseArea {
        id: input
        x: root.dragMode ? 0 : root.petAreaX
        y: root.dragMode ? 0 : root.petAreaY
        width: root.dragMode ? (root.screen ? root.screen.width : 1920) : root.petW
        height: root.dragMode ? (root.screen ? root.screen.height : 1080) : root.petH
        acceptedButtons: Qt.LeftButton | Qt.RightButton
        enabled: !root.clickThrough || root.dragMode
        hoverEnabled: false

        onPressed: (mouse) => {
            if (mouse.button === Qt.RightButton) {
                root.send({ t: "menuToggle", x: root.petX, y: root.petY, w: root.petW, h: root.petH })
                return
            }
            root.pressX = mouse.x
            root.pressY = mouse.y
            root.pressScreenX = (root.dragMode ? 0 : root.petX) + mouse.x
            root.pressScreenY = (root.dragMode ? 0 : root.petY) + mouse.y
            root.pressPetX = root.petX
            root.pressPetY = root.petY
            root.dragMoved = false
            root.dragActive = true
        }

        onPositionChanged: (mouse) => {
            if (!root.dragActive || !(mouse.buttons & Qt.LeftButton)) return
            var dx = mouse.x - root.pressX
            var dy = mouse.y - root.pressY
            if (!root.dragMoved && (Math.abs(dx) > 4 || Math.abs(dy) > 4)) {
                root.dragMoved = true
                root.dragMode = true
            }
            if (root.dragMoved && root.dragMode) {
                // dragMode 下 mouse 是屏幕坐标
                root.petX = Math.round(root.pressPetX + (mouse.x + root.insetX - root.pressScreenX))
                root.petY = Math.round(root.pressPetY + (mouse.y + root.insetY - root.pressScreenY))
            }
        }

        onReleased: (mouse) => {
            if (mouse.button === Qt.RightButton) return
            if (!root.dragActive) return
            root.dragActive = false
            if (root.dragMoved) {
                root.petX = Math.max(0, Math.min((root.screen ? root.screen.width : 1920) - root.petW, root.petX))
                root.petY = Math.max(0, Math.min((root.screen ? root.screen.height : 1080) - root.petH, root.petY))
                root.dragMode = false
                root.send({ t: "move", x: root.petX, y: root.petY, w: root.petW, h: root.petH })
            } else {
                root.send({ t: "pet" })
            }
        }
        onCanceled: {
            root.dragActive = false
            root.dragMode = false
        }
    }

    // 气泡
    property int bubbleW: Math.min(400, bubbleText.implicitWidth + 28)
    property int bubbleH: Math.min(160, bubbleText.implicitHeight + 18)

    Rectangle {
        id: bubble
        visible: root.bubbleVisible
        opacity: root.bubbleVisible ? 1 : 0
        Behavior on opacity { NumberAnimation { duration: 160 } }
        x: root.clampBubbleX((root.dragMode ? root.petX - root.insetX : root.petAreaX) + (root.petW - width) / 2)
        y: Math.max(6, (root.dragMode ? root.petY - root.insetY : root.petAreaY) - height - 6)
        width: root.bubbleW
        height: root.bubbleH
        radius: 12
        color: (root.cfg.theme === "day") ? "#f7faff" : "#f0121620"
        border.width: 1
        border.color: (root.cfg.theme === "day") ? "#cfd8e6" : "#35415a"

        Text {
            id: bubbleText
            x: 14
            y: 9
            width: Math.min(372, implicitWidth)
            text: root.bubbleData.text || ""
            color: (root.cfg.theme === "day") ? "#1b2434" : "#eef3ff"
            font.pixelSize: 13
            font.family: "Microsoft YaHei, Noto Sans CJK SC, system-ui"
            wrapMode: Text.Wrap
            maximumLineCount: 8
            elide: Text.ElideRight
            textFormat: Text.PlainText
        }

        // 气泡尾巴
        Rectangle {
            width: 12
            height: 12
            rotation: 45
            x: parent.width / 2 - 6
            y: parent.height - 7
            color: parent.color
            border.width: parent.border.width
            border.color: parent.border.color
            z: -1
        }
    }

    Timer {
        id: bubbleHideTimer
        repeat: false
        onTriggered: root.bubbleVisible = false
    }
    Timer {
        id: toastTimer
        interval: 1800
        repeat: false
        onTriggered: root.toastText = ""
    }
    Timer {
        id: hintTimer
        interval: 4200
        repeat: false
        running: true
        onTriggered: root.hintVisible = false
    }
    Timer {
        id: motionEndTimer
        repeat: false
        onTriggered: {
            root.motionActive = false
            root.motionName = ""
        }
    }
    Timer {
        id: layerRebuild
        interval: 120
        repeat: false
        onTriggered: {
            root.petVisible = true
            layerRebuildProbe.restart()
        }
    }
    Timer {
        id: forcedMoodTimer
        repeat: false
        onTriggered: root.forcedMood = ""
    }
    Timer {
        id: eventTick
        interval: 500
        repeat: true
        running: root.eventInfo !== null
        onTriggered: root.eventNow = Date.now()
    }

    // ---------------------------------------------------------------- 桥接
    Socket {
        id: sock
        path: root.socketPath
        connected: true

        parser: SplitParser {
            splitMarker: "\n"
            onRead: (line) => {
                if (line) root.handle(line)
            }
        }

        onConnectionStateChanged: {
            root.connected = sock.connected
            if (sock.connected) {
                retryTimer.stop()
                root.lastPong = Date.now()
                root.send({ t: "hello" })
            } else {
                retryTimer.restart()
            }
        }
        onError: (e) => {
            root.connected = false
            retryTimer.restart()
        }
    }

    function handle(line) {
        var msg
        try {
            msg = JSON.parse(line)
        } catch (e) {
            return
        }
        if (msg.t === "hello" || msg.t === "config") {
            if (msg.t === "hello") {
                if (msg.pet) {
                    root.petX = msg.pet.x
                    root.petY = msg.pet.y
                    root.insetX = msg.pet.insetX || 0
                    root.insetY = msg.pet.insetY || 0
                }
                if (msg.flavor) root.flavor = msg.flavor
                if (msg.mood) root.mood = msg.mood
                if (msg.event !== undefined) root.eventInfo = msg.event
                if (msg.bubble && msg.bubble.text) root.showBubble(msg.bubble.text, msg.bubble.duration)
            }
            if (msg.cfg) root.applyConfig(msg.cfg)
            if (msg.t === "hello") {
                root.petVisible = msg.visible !== false
                layerProbeTimer.restart()
            }
        } else if (msg.t === "state") {
            if (msg.mood) root.mood = msg.mood
        } else if (msg.t === "bubble") {
            root.showBubble(msg.text, msg.duration)
        } else if (msg.t === "bubbleStreamStart") {
            root.showBubble("…", 600000)
        } else if (msg.t === "bubbleChunk") {
            var cur = root.bubbleData.text
            root.bubbleData = { text: (cur === "…" ? "" : cur) + (msg.text || ""), duration: 600000 }
            root.bubbleVisible = true
        } else if (msg.t === "bubbleStreamEnd") {
            root.showBubble(root.bubbleData.text, msg.duration || 6000)
        } else if (msg.t === "toast") {
            root.showToast(msg.text)
        } else if (msg.t === "event") {
            root.eventInfo = msg.event || null
        } else if (msg.t === "motion") {
            root.playMotion(msg.name)
        } else if (msg.t === "expression") {
            root.forcedMood = msg.mood || ""
            forcedMoodTimer.interval = Math.max(200, Number(msg.duration) || 1600)
            forcedMoodTimer.restart()
        } else if (msg.t === "show") {
            root.petVisible = !!msg.visible
        } else if (msg.t === "pong") {
            root.lastPong = Date.now()
        } else if (msg.t === "petRect") {
            root.petX = msg.x
            root.petY = msg.y
            root.insetX = msg.insetX || 0
            root.insetY = msg.insetY || 0
        }
    }

    // 断线重连：QLocalSocket 出错后单写 connected=true 不会重试，需要重置 path。
    // 另外用心跳兜底：合成器/进程重启后 connected 可能还停在 true。
    function reconnect() {
        root.connected = false
        sock.connected = false
        sock.path = ""
        sock.path = root.socketPath
        sock.connected = true
        root.lastPong = Date.now()
    }
    Timer {
        id: retryTimer
        interval: 1500
        repeat: true
        running: !sock.connected
        onTriggered: root.reconnect()
    }
    Timer {
        interval: 2400
        repeat: true
        running: true
        onTriggered: {
            if (sock.connected) root.send({ t: "ping" })
            else root.reconnect()
        }
    }
    Timer {
        interval: 1000
        repeat: true
        running: true
        onTriggered: {
            if (sock.connected && root.lastPong > 0 && Date.now() - root.lastPong > 7000) {
                console.log("[sodiumpet] 心跳超时，重连桌宠桥")
                root.reconnect()
            }
        }
    }

    function learnLayerInset(text) {
        var data
        try { data = JSON.parse(text) } catch (e) { return }
        var found = null
        for (var mon in data) {
            var levels = data[mon].levels || {}
            for (var lv in levels) {
                var arr = levels[lv] || []
                for (var i = 0; i < arr.length; i++) {
                    if (arr[i].namespace === "sodiumpet") found = arr[i]
                }
            }
        }
        if (!found) return
        var reqX = root.petX - root.petAreaX - root.insetX
        var reqY = root.petY - root.petAreaY - root.insetY
        var offX = found.x - reqX
        var offY = found.y - reqY
        if (Math.abs(offX) > 1 && Math.abs(offX) < 400) root.insetX = offX
        if (Math.abs(offY) > 1 && Math.abs(offY) < 400) root.insetY = offY
    }

    Process {
        id: layerProbe
        command: ["hyprctl", "layers", "-j"]
        running: false
        stdout: StdioCollector {
            id: layerCollector
            waitForEnd: true
            onStreamFinished: root.learnLayerInset(layerCollector.text)
        }
    }
    Timer {
        id: layerProbeTimer
        interval: 700
        repeat: false
        onTriggered: {
            if (Quickshell.env("HYPRLAND_INSTANCE_SIGNATURE")) layerProbe.running = true
        }
    }
    Timer {
        id: layerRebuildProbe
        interval: 400
        repeat: false
        onTriggered: layerProbeTimer.restart()
    }

    Component.onCompleted: {
        // 没连上桥也先按默认位置显示，方便单独调试 QML
        var s = Quickshell.screens.length > 0 ? Quickshell.screens[0] : null
        if (s) {
            root.petX = s.width - root.petW - 24
            root.petY = s.height - root.petH
        }
        hintTimer.start()
    }
}
