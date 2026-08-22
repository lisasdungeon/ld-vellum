import {
  CONTAINER_ID_FLAG, MODULE_ID, WINDOWED_ITEM_TYPES,
  resolveItemType, ensureContainerFlags, getItemImageSrc
} from './VellumDataModel.js';

/**
 * Lisa's Dungeon Vellum — UIManager.js
 * Singleton window registry. Prevents duplicate sub-windows and routes
 * open/close/focus for ContainerWindow, NotepadWindow, and ImageWindow.
 * © 2026 Lisa's Dungeon. All rights reserved. See LICENSE.
 */

const _registry = new Map();

export class UIManager {

  /**
   * Open (or focus) a ContainerWindow for the given item.
   * @param {Item}  item
   * @param {Actor} actor
   */
  static async openContainer(item, actor) {
    const key = `container:${item.id}`;

    if (_registry.has(key)) {
      const existing = _registry.get(key);
      existing.bringToFront?.();
      return;
    }

    const { ContainerWindow } = await import('./ContainerWindow.js');
    const win = new ContainerWindow(item, actor, key);
    _registry.set(key, win);
    win.render(true);
  }

  /**
   * Open (or focus) a NotepadWindow for the given item.
   * @param {Item}  item
   * @param {Actor} actor
   */
  static async openNotepad(item, actor) {
    const key = `notepad:${item.id}`;

    if (_registry.has(key)) {
      const existing = _registry.get(key);
      existing.bringToFront?.();
      return;
    }

    const { NotepadWindow } = await import('./NotepadWindow.js');
    const win = new NotepadWindow(item, actor, key);
    _registry.set(key, win);
    win.render(true);
  }

  /**
   * Open (or focus) an ImageWindow for the given item.
   * @param {Item}  item
   * @param {Actor} actor
   * @param {{ pickIfEmpty?: boolean }} [options]
   */
  static async openImage(item, actor, { pickIfEmpty = false } = {}) {
    const key = `image:${item.id}`;

    if (_registry.has(key)) {
      const existing = _registry.get(key);
      existing.bringToFront?.();
      if (pickIfEmpty && !getItemImageSrc(item)) existing.pickImage?.();
      return true;
    }

    const { ImageWindow } = await import('./ImageWindow.js');
    const win = new ImageWindow(item, actor, key);
    _registry.set(key, win);
    await win.render(true);
    if (pickIfEmpty && !getItemImageSrc(item)) win.pickImage();
    return true;
  }

  /**
   * Open the dedicated sub-window for container / notepad / image items.
   * @param {Item}  item
   * @param {Actor} actor
   * @param {{ pickIfEmpty?: boolean }} [options]
   * @returns {Promise<boolean>} true if a sub-window was opened
   */
  static async openForItem(item, actor, options = {}) {
    const type = resolveItemType(item);
    if (type === 'container') {
      await ensureContainerFlags(item);
      await this.openContainer(item, actor);
      return true;
    }
    if (type === 'notepad') {
      await this.openNotepad(item, actor);
      return true;
    }
    if (type === 'image') {
      await this.openImage(item, actor, options);
      return true;
    }
    return false;
  }

  /**
   * Whether this item opens a Vellum sub-window instead of the item sheet.
   * @param {Item} item
   * @returns {boolean}
   */
  static isWindowedType(item) {
    return WINDOWED_ITEM_TYPES.has(resolveItemType(item));
  }

  /**
   * Remove a window from the registry (called on close).
   * @param {string} key
   */
  static deregister(key) {
    _registry.delete(key);
  }

  /**
   * Re-render an open container window for a given item id.
   * @param {string} itemId
   */
  static refreshContainer(itemId) {
    const win = _registry.get(`container:${itemId}`);
    if (win?.rendered) win.render();
  }

  /**
   * Re-render an open image window for a given item id.
   * @param {string} itemId
   */
  static refreshImage(itemId) {
    const win = _registry.get(`image:${itemId}`);
    if (win?.rendered) win.render();
  }

  /**
   * Refresh container and image windows affected by an item update.
   * @param {Item} item
   * @param {string|null} previousContainerId
   */
  static refreshForItem(item, previousContainerId = null) {
    this.refreshContainer(item.id);
    this.refreshImage(item.id);

    const currentContainerId = item.getFlag(MODULE_ID, CONTAINER_ID_FLAG) ?? null;
    if (currentContainerId) this.refreshContainer(currentContainerId);
    if (previousContainerId && previousContainerId !== currentContainerId) {
      this.refreshContainer(previousContainerId);
    }
  }

  /**
   * Close all open vellum sub-windows (e.g. when actor sheet closes).
   */
  static closeAll() {
    for (const [key, win] of _registry.entries()) {
      win.close({ force: true });
      _registry.delete(key);
    }
  }
}
