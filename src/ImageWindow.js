/**
 * Lisa's Dungeon Vellum — ImageWindow.js
 * ApplicationV2 sub-window that opens when an Image item is double-clicked.
 * Displays the picture stored on the item's flags.
 * © 2026 Lisa's Dungeon. All rights reserved. See LICENSE.
 */

import { MODULE_ID, getItemImageSrc, setItemImageSrc } from './VellumDataModel.js';
import { UIManager } from './UIManager.js';

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

export class ImageWindow extends HandlebarsApplicationMixin(ApplicationV2) {

  /** @param {Item} item  @param {Actor} actor  @param {string} registryKey */
  constructor(item, actor, registryKey) {
    super({ id: `ld-vellum-image-${item.id}` });
    this._item        = item;
    this._actor       = actor;
    this._registryKey = registryKey;
  }

  // ─── ApplicationV2 Config ─────────────────────────────────────────────────

  static DEFAULT_OPTIONS = {
    classes:  ['ld-vellum', 'image-window'],
    position: { width: 640, height: 560 },
    window:   { resizable: true }
  };

  static PARTS = {
    main: { template: `modules/${MODULE_ID}/templates/image-window.hbs` }
  };

  get title() {
    return this._item.name ?? 'Image';
  }

  // ─── Context ──────────────────────────────────────────────────────────────

  async _prepareContext(options) {
    this._item = this._actor.items.get(this._item.id) ?? this._item;
    const src = getItemImageSrc(this._item);
    return {
      item:     this._item,
      imageSrc: src,
      hasImage: !!src,
      canEdit:  !!this._item.isOwner,
      moduleId: MODULE_ID
    };
  }

  // ─── Listeners ────────────────────────────────────────────────────────────

  async _onRender(context, options) {
    await super._onRender?.(context, options);
    if (!context.canEdit) return;

    this.element.querySelector('.vellum-image-change')
      ?.addEventListener('click', e => {
        e.preventDefault();
        this.pickImage();
      });

    if (!context.hasImage) {
      this.element.querySelector('.vellum-image-frame')
        ?.addEventListener('click', () => this.pickImage());
    }
  }

  /**
   * Open Foundry's FilePicker to choose or upload an image.
   */
  pickImage() {
    const FP = foundry.applications.apps.FilePicker.implementation;
    const current = getItemImageSrc(this._item) || this._item.img || '';
    new FP({
      type:    'image',
      current,
      callback: path => this._setImage(path)
    }).browse();
  }

  async _setImage(path) {
    await setItemImageSrc(this._item, path);
    this._item = this._actor.items.get(this._item.id) ?? this._item;
    return this.render();
  }

  // ─── Close ────────────────────────────────────────────────────────────────

  async close(options = {}) {
    UIManager.deregister(this._registryKey);
    return super.close(options);
  }
}
