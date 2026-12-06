const { AbstractEntity } = await import('./svision/js/abstractEntity.js?ver='+window.srcVersion);
const { ButtonEntity } = await import('./svision/js/platform/canvas2D/buttonEntity.js?ver='+window.srcVersion);
const { SpriteEntity } = await import('./svision/js/platform/canvas2D/spriteEntity.js?ver='+window.srcVersion);
const { SpriteTool } = await import('./svision/js/spriteTool.js?ver='+window.srcVersion);
const { TextEntity } = await import('./svision/js/platform/canvas2D/textEntity.js?ver='+window.srcVersion);
const { Tool } = await import('./svision/js/tool.js?ver='+window.srcVersion);
const { ZXColor } = await import('./svision/js/platform/canvas2D/zx/zxColor.js?ver='+window.srcVersion);
// begin code

/**
 * The ZX Spectrum border: the optional exit (X) button, the two halves used by
 * the touch controls, the developer-mode banner, the FPS indicator — and the
 * loading stripes.
 *
 * The stripe animation is the tape one (pilot tone, data, and the screech of
 * a broken load), driven by TapeLoadingModel. ★ Booty's two turbo blocks get
 * the same stripes as the ROM blocks: the loader in the BASIC calls the ROM's
 * own `LD-EDGE-2` / `LD-SYNC` with `C` = 34 ($22), the value the ROM's
 * `LD-BYTES` sets itself (sources/docs/tape_layout.md, layer 2). Only the
 * pilot is short, and that is in the sound, not in the colours.
 *
 * ? What the game itself does with the border is M2: the program sets it
 * black before it loads (`BORDER 0` in the BASIC, tools/traceloading.py) and
 * every frame captured off the running game has it black so far.
 *
 * ★ **The FPS indicator belongs to the border, not to the picture** (R-045,
 * point 5): the picture is compared with the original byte for byte
 * (tools/matchscreen.mjs) and text over it would break exactly the gauge the
 * indicator is for. The shape is impossiblemission's (`setFps`).
 */
export class BorderEntity extends AbstractEntity {

  constructor(enableExit, enableGameControls) {
    super(null, 0, 0, 0, 0, false, false);
    this.id = 'BorderEntity';

    this.enableExit = enableExit;
    this.enableGameControls = enableGameControls;

    this.diff = 0;
    this.animation = false;
    this.stripes = [];
    this.style = {
      pilotTone: {colors: ['cyan', 'red'], stripeHeight: 10},
      dataTone: {colors: ['blue', 'yellow'], stripeHeight: 3},
      screech: {colors: ['white', 'yellow', 'cyan', 'green', 'magenta', 'red', 'blue', 'black'], stripeHeight: 1}
    };

    this.escapeEntity = null;
    this.escapeScale = 2;

    this.leftControlEntity = null;
    this.rightControlEntity = null;
    // An icon of what each half of the screen does: an eight-way stick on one
    // and a sword on the other. Drawn **in the border only**, never over the
    // playfield.
    this.leftIconEntity = null;
    this.rightIconEntity = null;
    this.gameControlIcons = false;
    this.devModeNameEntity = null;
    this.fpsEntity = null;
  } // constructor

  init() {
    super.init();

    if (this.enableExit) {
      if (this.app.layout.ratio > 2) {
        this.escapeScale = 1;
      }
      this.escapeEntity = new ButtonEntity(this, this.app.fonts.zxFonts8x8Mono, 0, 0, this.escapeScale*8, this.escapeScale*8, 'X', {id: 'keyPress', key: 'Escape'}, [], false, false, {scale: this.escapeScale, clickColor: '#7a7a7aff'});
      this.addEntity(this.escapeEntity);
    }

    if (this.enableGameControls) {
      this.leftControlEntity = new AbstractEntity(this, 0, 0, 0, 0, false, false);
      this.addEntity(this.leftControlEntity);
      this.rightControlEntity = new AbstractEntity(this, 0, 0, 0, 0, false, false);
      this.addEntity(this.rightControlEntity);

      this.leftIconEntity = new SpriteEntity(this, 0, 0, ZXColor.white, false, 0, 0);
      this.leftIconEntity.hide = true;
      this.addEntity(this.leftIconEntity);
      this.rightIconEntity = new SpriteEntity(this, 0, 0, ZXColor.white, false, 0, 0);
      this.rightIconEntity.hide = true;
      this.addEntity(this.rightIconEntity);
    }

    // `devModeName` is a string or nothing: `undefined !== false` is true, so
    // the type is checked rather than the value (impossiblemission)
    if (typeof this.app.devModeName === 'string') {
      this.fpsEntity = new TextEntity(this, this.app.fonts.fonts5x5, 0, 0, 110, 7,
                                      '', ZXColor.brightGreen, false, {margin: 1});
      this.addEntity(this.fpsEntity);
    }

    if (typeof this.app.devModeName === 'string') {
      this.devModeNameEntity = new TextEntity(this, this.app.fonts.fonts5x5, 0, -7, 100, 7, '', false, false, {margin: 1});
      var cfgLen = this.app.devModeName.indexOf('}');
      this.devModeNameEntity.setText(this.app.devModeName.substring(cfgLen+1));
      var cfg = null;
      try {
        cfg = JSON.parse(this.app.devModeName.substring(1, cfgLen+1));
        Object.keys(cfg).forEach((item) => {
          this.devModeNameEntity[item] = cfg[item];
        });
      } catch (error) {
        console.error(error.message);
      }
      // no width in the configuration: the banner is as wide as its text (R-025)
      if (!cfg || !('width' in cfg)) {
        this.devModeNameEntity.width = this.devModeNameEntity.lineWidth(this.devModeNameEntity.text)+2;
      }
      this.addEntity(this.devModeNameEntity);
    }
  } // init

  /**
   * What the dev-mode indicator says, in the one shape every game has
   * (R-045): `loops/ticks/message draws/loop draws FPS`.
   * @param {string} text - For instance `60/50/50/10 FPS`.
   */
  setFps(text) {
    // setText knows when nothing changed and keeps the cache
    if (this.fpsEntity) { this.fpsEntity.setText(text); }
  } // setFps

  /**
   * Sets the touch-control icons for the two halves of the screen.
   * @param {Object|false} left - The left half's icon (`controlsOptions.touchscreen.icons`).
   * @param {Object|false} right - The right half's icon.
   */
  setGameControlIcons(left, right) {
    if (!this.enableGameControls) {
      return;
    }
    this.gameControlIcons = !!(left && right);
    [{entity: this.leftIconEntity, icon: left},
     {entity: this.rightIconEntity, icon: right}].forEach((item) => {
      if (item.icon) {
        item.entity.setGraphicsData('compressedSpriteData' in item.icon
                                    ? SpriteTool.decode(item.icon.compressedSpriteData)
                                    : item.icon);
      }
    });
    this.layoutGameControlIcons();
  } // setGameControlIcons

  /**
   * Places the icons in the border: when the side border is wide enough (phone
   * in landscape), each goes beside its half; when the bottom one is tall
   * enough (phone in portrait), both go under the playfield. Otherwise they
   * are not drawn – never over the game.
   */
  layoutGameControlIcons() {
    if (!this.enableGameControls || !this.leftIconEntity || this.model == null) {
      return;
    }
    var icons = [this.leftIconEntity, this.rightIconEntity];
    if (!this.gameControlIcons || icons.some((icon) => icon.width == 0)) {
      icons.forEach((icon) => { icon.hide = true; });
      return;
    }
    var margin = 2;
    var beside = Math.max(...icons.map((icon) => icon.width))+2*margin;
    var below = Math.max(...icons.map((icon) => icon.height))+2*margin;
    if (this.model.borderWidth >= beside) {
      // phone in landscape: each half gets its icon in the side border
      icons.forEach((icon, i) => {
        icon.x = (i == 0 ? 0 : this.width-this.model.borderWidth)
                 +Math.floor((this.model.borderWidth-icon.width)/2);
        icon.y = Math.floor((this.height-icon.height)/2);
        icon.hide = false;
      });
    } else if (this.model.borderHeight >= below) {
      // phone in portrait: both in the bottom border, each over its half
      var top = this.height-this.model.borderHeight;
      icons.forEach((icon, i) => {
        icon.x = Math.floor(this.width*(1+2*i)/4-icon.width/2);
        icon.y = top+Math.floor((this.model.borderHeight-icon.height)/2);
        icon.hide = false;
      });
    } else {
      // they do not fit the border and are not drawn over the playfield
      icons.forEach((icon) => { icon.hide = true; });
    }
  } // layoutGameControlIcons

  drawEntity() {
    super.drawEntity();

    if (this.escapeEntity) {
      var penColor = ZXColor.brightWhite;
      if (this.animation !== false) {
        penColor = ZXColor.black;
      }
      switch (this.bkColor) {
        case ZXColor.white:
        case ZXColor.yellow:
        case ZXColor.cyan:
          penColor = ZXColor.black;
          break;
      }
      if (this.escapeEntity.penColor !== penColor) {
        this.escapeEntity.setPenColor(penColor);
      }
    }

    if (this.animation === false) {
      this.drawSubEntities();
      return;
    }

    var y = 0;
    var color = 0;
    if (this.animation == 'screech') {
      color = Math.floor(Math.random()*this.style[this.animation].colors.length);
    } else {
      color = Math.floor(this.diff/10);
    }
    if (this.stripes.length == 0) {
      while (y < this.height) {
        var stripeHeight = this.style[this.animation].stripeHeight;
        if ((y == 0) && (this.animation == 'pilotTone')) {
          stripeHeight = 10-this.diff%10;
        }
        var extraStripe = 0;
        if (this.animation == 'dataTone') {
          extraStripe = Math.round(Math.random()*stripeHeight);
        }
        if (this.animation == 'screech') {
          if (this.style[this.animation].colors[color] != 'black') {
            extraStripe = Math.round(Math.random()*6);
          }
        }
        if (y+stripeHeight+extraStripe > this.height) {
          stripeHeight = this.height-y-extraStripe;
        }
        this.stripes.push({y: y, height: stripeHeight+extraStripe, color: ZXColor[this.style[this.animation].colors[color]]});
        y += stripeHeight+extraStripe;
        if (this.animation == 'screech') {
          color = Math.floor(Math.random()*this.style[this.animation].colors.length);
        } else {
          color = Tool.cycleInc(color, 0, this.style[this.animation].colors.length-1);
        }
      }
    }
    for (var s = 0; s < this.stripes.length; s++) {
      this.app.layout.paintRect(this.app.stack.ctx, 0, this.stripes[s].y, this.width, this.stripes[s].height, this.stripes[s].color);
    }
    this.drawSubEntities();
  } // drawEntity

  handleEvent(event) {
    if (super.handleEvent(event)) {
      return true;
    }

    switch (event.id) {
      case 'setBorderAnimation':
        this.animation = event.value;
        if (this.animation === 'pilotTone' || this.animation === 'screech') {
          this.sendEvent(0, 50, {id: 'moveStripes'});
        }
        return true;
      case 'moveStripes':
        this.stripes = [];
        if (this.animation !== false) {
          if (this.animation == 'screech') {
            this.diff = Math.floor(Math.random()*this.style[this.animation].colors.length*10);
          } else {
            this.diff = Tool.cycleInc(this.diff, 0, this.style[this.animation].colors.length*10-1);
          }
          this.sendEvent(0, 50, {id: 'moveStripes'});
        }
        return true;
      case 'resizeModel':
        if (this.escapeEntity) {
          if (this.model.borderHeight < this.escapeScale*8) {
            this.escapeEntity.x = this.model.borderWidth+this.model.desktopEntity.width;
            this.escapeEntity.y = this.model.borderHeight;
          } else {
            this.escapeEntity.x = this.model.borderWidth+this.model.desktopEntity.width-this.escapeScale*8;
            this.escapeEntity.y = this.model.borderHeight-this.escapeScale*8;
          }
        }
        
        if (this.enableGameControls) {
          var w = Math.floor(this.width/2);

          this.leftControlEntity.x = 0;
          this.leftControlEntity.y = 0;
          this.leftControlEntity.width = w;
          this.leftControlEntity.height = this.height;

          this.rightControlEntity.x = this.width-w;
          this.rightControlEntity.y = 0;
          this.rightControlEntity.width = w;
          this.rightControlEntity.height = this.height;

          this.layoutGameControlIcons();
        }

        if (this.fpsEntity) {
          // bottom left in the border, under the picture; at the top when
          // there is no room at the bottom
          this.fpsEntity.x = 1;
          this.fpsEntity.y = this.model.borderHeight >= 7
            ? this.height-this.model.borderHeight : 0;
        }

        if (this.devModeNameEntity) {
          this.devModeNameEntity.x = Math.floor((this.width-this.devModeNameEntity.width)/2);
          this.devModeNameEntity.y = Math.max(Math.floor((this.app.model.borderHeight-this.devModeNameEntity.height)/2), 0);
        }
        break;
    }

    return false;
  } // handleEvent

} // BorderEntity
