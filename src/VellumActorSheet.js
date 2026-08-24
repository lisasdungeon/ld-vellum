/**
 * Lisa's Dungeon Vellum — VellumActorSheet.js
 * ApplicationV2 actor sheet for the Vellum character sheet.
 * © 2026 Lisa's Dungeon. All rights reserved. See LICENSE.
 */

import {
  getVellumData, setVellumData, buildStats, MODULE_ID, WEIGHTLESS_CATEGORIES,
  CONTAINER_ID_FLAG, itemSlotCost, weaponStatTag, armorStatTag, spellStatTag,
  resolveItemCategory, isItemRollable, resolveItemType, getContainerCapacity,
  isItemEquipped, canEquipItem
} from './VellumDataModel.js';
import { VellumSheetEvents } from './VellumSheetEvents.js';
import { toggleTokenGlow } from './VellumTokenGlow.js';

const { ActorSheetV2 } = foundry.applications.sheets;
const { HandlebarsApplicationMixin } = foundry.applications.api;

export class VellumActorSheet extends HandlebarsApplicationMixin(ActorSheetV2) {

  static DEFAULT_OPTIONS = {
    classes:  ['ld-vellum', 'sheet', 'actor'],
    position: { width: 740, height: 900 },
    dragDrop: [
      { dropSelector: null }
    ],
    window:   {
      resizable: true,
      controls: [
        {
          icon:    'fas fa-fire',
          label:   'Toggle Token Glow',
          action:  'toggleTokenGlow'
        }
      ]
    },
    form:     { submitOnChange: false, closeOnSubmit: false },
    actions:  {
      toggleTokenGlow: async function() {
        const enabled = await toggleTokenGlow(this.actor);
        ui.notifications.info(
          `Lisa's Dungeon Vellum: Token glow ${enabled ? 'enabled' : 'disabled'} for ${this.actor.name}.`
        );
        this.render();
      }
    }
  };

  static PARTS = {
    main: { template: `modules/${MODULE_ID}/templates/actor-sheet.hbs` }
  };

  get title() {
    return this.actor.name ?? 'Character';
  }

  static TRAIT_CATEGORIES = new Set(['talent', 'trait', 'knowledge', 'phobia', 'charm']);

  _inventoryUsed() {
    return this._prepareInventory()
      .filter(i => !i.isWeightless)
      .reduce((sum, i) => sum + i.slotCost, 0);
  }

  _containerUsed(container) {
    return this.actor.items.contents
      .filter(item =>
        item.id !== container.id &&
        item.getFlag(MODULE_ID, CONTAINER_ID_FLAG) === container.id
      )
      .reduce((sum, item) => sum + itemSlotCost(item), 0);
  }

  static _contentEntryId(entry) {
    if (entry == null) return '';
    if (typeof entry === 'string') return entry.trim();
    return String(entry.itemId ?? entry.id ?? entry.itemUuid ?? entry.uuid ?? '').trim();
  }

  static _entryMatchesItem(entryId, item) {
    if (!entryId || !item) return false;
    const id = String(item.id);
    const uuid = String(item.uuid ?? '');
    if (entryId === id || (uuid && entryId === uuid)) return true;
    return uuid.endsWith(`.${entryId}`) || entryId.endsWith(`.${id}`);
  }

  async _removeItemFromContainer(item) {
    const containerId = item.getFlag(MODULE_ID, CONTAINER_ID_FLAG);
    if (!containerId) return;

    const container = this.actor.items.get(containerId);
    if (container) {
      const contents = (container.getFlag(MODULE_ID, 'contents') ?? []).filter(entry => {
        const entryId = VellumActorSheet._contentEntryId(entry);
        if (!entryId) return true;
        return !VellumActorSheet._entryMatchesItem(entryId, item);
      });
      const used = this.actor.items.contents
        .filter(contained =>
          contained.id !== item.id &&
          contained.getFlag(MODULE_ID, CONTAINER_ID_FLAG) === containerId
        )
        .reduce((sum, contained) => sum + itemSlotCost(contained), 0);
      await container.update({
        [`flags.${MODULE_ID}.contents`]: contents,
        [`flags.${MODULE_ID}.used`]: used
      });
    }

    if (item.getFlag(MODULE_ID, CONTAINER_ID_FLAG)) {
      await item.unsetFlag(MODULE_ID, CONTAINER_ID_FLAG);
    }
  }

  // ─── Context ──────────────────────────────────────────────────────────────

  async _prepareContext(options) {
    const vellum = getVellumData(this.actor);
    const invMax = Math.max(10, vellum.str?.score ?? 10);

    const inventory = this._prepareInventory();
    const { attacksItems, inventorySlots } = this._splitInventory(inventory, invMax);
    const charmItem = this._prepareCharmItem();

    // Always show Talents, Traits, Knowledge, Phobia (drag-to-reorder item lists).
    const SECTION_DEFAULTS = ['talent', 'trait', 'knowledge', 'phobia'];
    const SECTION_LABELS = {
      talent:    'Talents',
      trait:     'Traits',
      knowledge: 'Knowledge',
      phobia:    'Phobia'
    };
    const savedOrder = this.actor.getFlag(MODULE_ID, 'bgSectionOrder');
    let sectionOrder = Array.isArray(savedOrder)
      ? savedOrder.filter(k => SECTION_LABELS[k])
      : [...SECTION_DEFAULTS];
    for (const key of SECTION_DEFAULTS) {
      if (!sectionOrder.includes(key)) sectionOrder.push(key);
    }
    const sectionItems = {
      talent:    this._prepareTraitItems('talent'),
      trait:     this._prepareTraitItems('trait'),
      knowledge: this._prepareTraitItems('knowledge'),
      phobia:    this._prepareTraitItems('phobia'),
    };
    const bgSections = sectionOrder.map(key => ({
      key,
      label: SECTION_LABELS[key],
      items: sectionItems[key] ?? []
    }));

    const actorFlags    = this.actor.getFlag(MODULE_ID, 'actorSettings') ?? {};
    const blessingCount = actorFlags.blessingCount ?? (game.settings.get(MODULE_ID, 'blessingCount') ?? 3);

    // Only physical (non-weightless) items consume inventory slots
    const inventoryUsed = inventory
      .filter(i => !i.isWeightless)
      .reduce((sum, i) => sum + i.slotCost, 0);
    const xpLevel = Math.max(1, Math.min(vellum.level ?? 1, 20));
    const xpMax   = xpLevel * 10;

    // When the game system owns AC, the sheet displays it read-only so edits
    // are not silently overwritten by getVellumData's system bridge.
    const acFromSystem = this.actor.system?.attributes?.ac !== undefined;

    return {
      actor:           this.actor,
      vellum,
      statsLeft:       buildStats(vellum, ['str', 'dex', 'con']),
      statsRight:      buildStats(vellum, ['int', 'wis', 'cha']),
      inventory,
      attacksItems,
      hasAttacks:      attacksItems.length > 0,
      inventorySlots,
      inventoryUsed,
      inventoryMax:    invMax,
      charmItem,
      bgSections,
      blessingCount,
      showB1:          blessingCount >= 1,
      showB2:          blessingCount >= 2,
      showB3:          blessingCount >= 3,
      tokenGlowEnabled: this.actor.getFlag(MODULE_ID, 'tokenGlow') ?? false,
      acFromSystem,
      xpMax,
      moduleId:      MODULE_ID,
      isOwner:       this.actor.isOwner,
      isGM:          game.user.isGM
    };
  }

  _prepareCharmItem() {
    const it = this.actor.items.contents.find(
      i => i.getFlag(MODULE_ID, 'category') === 'charm'
    );
    if (!it) return null;
    return {
      itemId:   String(it.id),
      itemName: String(it.name ?? ''),
      itemImg:  it.img ?? ''
    };
  }

  _prepareInventory() {
    const vellum = getVellumData(this.actor);
    const slots = [];
    let autoSlot = 1000; // high number so auto-slotted items sort after manually slotted ones
    for (const it of this.actor.items.contents) {
      const category = resolveItemCategory(it);
      const containerId = it.getFlag(MODULE_ID, CONTAINER_ID_FLAG);
      // Items in trait/talent/knowledge/phobia/charm categories are shown elsewhere, not in inventory
      if (containerId || VellumActorSheet.TRAIT_CATEGORIES.has(category)) continue;
      const slot = it.getFlag(MODULE_ID, 'slot') ?? autoSlot++;
      const type     = resolveItemType(it);
      const damage   = it.getFlag(MODULE_ID, 'damage')   ?? '';
      const weight   = it.getFlag(MODULE_ID, 'weight')   ?? '';
      const equipped = isItemEquipped(it);
      const canEquip = canEquipItem(it, category);
      const capacity = type === 'container' ? getContainerCapacity(it) : null;
      const used     = type === 'container' ? this._containerUsed(it) : null;
      const cost     = itemSlotCost(it);

      // Weightless: spell/ability categories don't consume inventory slots
      const isWeightless = WEIGHTLESS_CATEGORIES.has(category);
      const isWeapon     = category === 'weapon' || !!(it.system?.isWeapon);
      const isRollable   = isItemRollable(it, category);

      // Roll-stat display: damage+mod for weapons, AC for armor/shields, DC for spells
      let statTag = '';
      if (isWeapon || category === 'weapon') statTag = weaponStatTag(it, vellum);
      else if (category === 'armor' || category === 'shield') statTag = armorStatTag(it);
      else if (category === 'spell') statTag = spellStatTag(it);

      // Build tags array for display
      const tags = [];
      if (statTag) tags.push(statTag);
      else if (damage) tags.push(damage);
      if (category !== 'gear') tags.push(category.charAt(0).toUpperCase() + category.slice(1));
      if (type === 'container') tags.push('Container');
      if (type === 'image') tags.push('Image');
      if (weight)  tags.push(weight);
      if (cost > 1) tags.push(`${cost} slots`);
      if (type === 'container') tags.push(`${used ?? 0}/${capacity}`);

      const openHint = type === 'container' ? 'Click to open container'
        : type === 'notepad' ? 'Click to open notepad'
        : type === 'image' ? 'Click to view image'
        : 'Click to edit';

      slots.push({
        slot,
        itemId:      String(it.id),
        itemName:    String(it.name ?? ''),
        itemImg:     it.img ?? '',
        isContainer: type === 'container',
        isNotepad:   type === 'notepad',
        isImage:     type === 'image',
        openHint,
        isWeapon,
        isWeightless,
        isRollable,
        canEquip,
        equipped,
        damage,
        weight,
        category,
        tags,
        capacity,
        used,
        slotCost: cost
      });
    }
    return slots.sort((a, b) => a.slot - b.slot);
  }

  /** Split inventory into Attacks & Abilities vs numbered pack slots. */
  _splitInventory(inventory, invMax) {
    const attacksItems = inventory.filter(i => {
      if (i.category === 'spell' || i.category === 'ability' || i.isWeightless) return true;
      if (i.isWeapon || i.category === 'weapon') return !!i.equipped;
      return false;
    });
    const packItems = inventory.filter(i => !i.isWeightless);
    return { attacksItems, inventorySlots: this._buildNumberedSlots(packItems, invMax) };
  }

  /** Cairn-style slots 1..invMax; multi-slot items span consecutive lines. */
  _buildNumberedSlots(items, invMax) {
    const sorted = [...items].sort((a, b) => (a.slot ?? 0) - (b.slot ?? 0));
    const primaryAt = new Map();      // slotNum -> item
    const continuationAt = new Map(); // slotNum -> item
    const blocked = new Set();

    const rangeFree = (start, cost) => {
      if (start < 1) return false;
      for (let i = 0; i < cost; i++) {
        const s = start + i;
        if (s > invMax || blocked.has(s)) return false;
      }
      return true;
    };

    const place = (start, item, cost) => {
      primaryAt.set(start, item);
      blocked.add(start);
      for (let i = 1; i < cost; i++) {
        continuationAt.set(start + i, item);
        blocked.add(start + i);
      }
    };

    let cursor = 1;
    const overflow = [];

    for (const item of sorted) {
      // Visual span is at least 1 row even when system cost is 0 (e.g. backpack).
      const rawCost = Number(item.slotCost);
      const cost = Math.max(1, Math.min(
        Number.isFinite(rawCost) && rawCost >= 0 ? (rawCost || 1) : 1,
        invMax
      ));
      let n = Number(item.slot);

      if (!Number.isFinite(n) || n < 1 || !rangeFree(n, cost)) {
        while (cursor <= invMax && !rangeFree(cursor, cost)) cursor++;
        n = cursor <= invMax ? cursor : null;
      }

      if (n != null && rangeFree(n, cost)) {
        place(n, item, cost);
        if (n <= cursor) cursor = n + cost;
      } else {
        overflow.push(item);
      }
    }

    const slots = [];
    for (let i = 1; i <= invMax; i++) {
      const item = primaryAt.get(i);
      const cont = continuationAt.get(i);
      if (item) {
        slots.push({
          slotNum: i,
          empty: false,
          isContinuation: false,
          overflow: false,
          ...item
        });
      } else if (cont) {
        slots.push({
          slotNum: i,
          empty: false,
          isContinuation: true,
          overflow: false,
          itemId: cont.itemId,
          itemName: cont.itemName,
          equipped: cont.equipped,
          slotCost: cont.slotCost
        });
      } else {
        slots.push({ slotNum: i, empty: true, isContinuation: false, overflow: false });
      }
    }

    let overflowNum = invMax + 1;
    for (const item of overflow) {
      slots.push({
        slotNum: overflowNum++,
        empty: false,
        isContinuation: false,
        overflow: true,
        ...item
      });
    }
    return slots;
  }

  _prepareTraitItems(category) {
    return this.actor.items.contents
      .filter(it => it.getFlag(MODULE_ID, 'category') === category)
      .sort((a, b) => (a.getFlag(MODULE_ID, 'traitSort') ?? 0) - (b.getFlag(MODULE_ID, 'traitSort') ?? 0))
      .map(it => ({
        itemId:      String(it.id),
        itemName:    String(it.name ?? ''),
        itemImg:     it.img ?? '',
        description: it.system?.description?.value
                  ?? it.system?.description
                  ?? it.getFlag(MODULE_ID, 'description')
                  ?? ''
      }));
  }

  // ─── Drop handling ────────────────────────────────────────────────────────

  _getDropData(event) {
    try {
      const TE = foundry.applications.ux?.TextEditor?.implementation;
      if (typeof TE?.getDragEventData === 'function') return TE.getDragEventData(event);
    } catch { /* fall through */ }
    const text = event.dataTransfer?.getData('text/plain')
      || event.dataTransfer?.getData('application/json')
      || '';
    if (!text) return null;
    try { return JSON.parse(text); } catch { return null; }
  }

  /**
   * If this actor already owns the dropped item, return the live embedded
   * document. Foundry's fromDropData often returns an unparented clone with
   * the same id — treating that as a new item is what duplicated container
   * contents into the pack.
   */
  _resolveOwnedItem(item) {
    if (!item) return null;
    if (item.parent === this.actor) return this.actor.items.get(item.id) ?? item;
    if (item.id && this.actor.items.has(item.id)) return this.actor.items.get(item.id);
    const uuid = item.uuid;
    if (uuid) {
      const found = this.actor.items.find(i => i.uuid === uuid);
      if (found) return found;
    }
    return null;
  }

  async _onDrop(event) {
    const data = this._getDropData(event);
    if (data?.type !== 'Item') return super._onDrop?.(event);

    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation?.();

    let item = null;
    if (data.id) item = this.actor.items.get(data.id) ?? null;
    if (!item && data.uuid) {
      try { item = await fromUuid(data.uuid); } catch { item = null; }
    }
    if (!item) {
      try { item = await Item.implementation.fromDropData(data); } catch { item = null; }
    }
    if (!item) return null;

    // Skip the drop hook for items already on this actor so other handlers
    // cannot create a second copy while we are only moving them.
    if (!this._resolveOwnedItem(item)) {
      const allowed = Hooks.call('dropActorSheetData', this.actor, this, data);
      if (allowed === false) return null;
    }
    return this._onDropItem(event, item);
  }

  async _onDropItem(event, item) {
    if (!this.actor.isOwner) return null;

    const owned = this._resolveOwnedItem(item);
    const working = owned ?? item;

    // Check drop target — trait list, charm slot, or numbered inventory slot
    const traitList  = event.target?.closest?.('.vellum-trait-list[data-category]');
    const charmSlot  = event.target?.closest?.('.vellum-charm-slot');
    const packSlot   = event.target?.closest?.('.vellum-inv-slot[data-slot-num]');
    const dropCategory = charmSlot ? 'charm' : (traitList?.dataset?.category ?? null);
    const targetSlotNum = packSlot ? Number(packSlot.dataset.slotNum) : null;
    const RECLASSIFY_CATEGORIES = new Set(['talent', 'trait', 'knowledge', 'phobia', 'charm']);
    const currentCategory = resolveItemCategory(working);
    const currentContainerId = working.getFlag?.(MODULE_ID, CONTAINER_ID_FLAG) ?? null;
    const isWeightlessItem = WEIGHTLESS_CATEGORIES.has(currentCategory)
      || !!(working.system?.isSpell)
      || !!(working.system?.isAbility);
    const isOnThisActor = !!owned;
    const currentCountsTowardInventory =
      isOnThisActor &&
      !currentContainerId &&
      !isWeightlessItem &&
      !VellumActorSheet.TRAIT_CATEGORIES.has(currentCategory);
    const nextCategory = dropCategory ?? currentCategory;
    const nextCountsTowardInventory =
      !isWeightlessItem &&
      !VellumActorSheet.TRAIT_CATEGORIES.has(nextCategory);
    const inventoryMax = Math.max(10, getVellumData(this.actor).str?.score ?? 10);
    const inventoryUsed = this._inventoryUsed();
    const cost = itemSlotCost(working);
    const nextInventoryUsed = inventoryUsed
      - (currentCountsTowardInventory ? cost : 0)
      + (nextCountsTowardInventory ? cost : 0);

    if (nextCountsTowardInventory && nextInventoryUsed > inventoryMax) {
      ui.notifications.warn(`Inventory is full (${inventoryUsed}/${inventoryMax}).`);
      return null;
    }

    if (owned) {
      // Already on this actor — move / reclassify, never create a second copy
      if (dropCategory && RECLASSIFY_CATEGORIES.has(dropCategory)) {
        if (currentContainerId) await this._removeItemFromContainer(owned);
        if (dropCategory === 'charm') {
          const existing = this.actor.items.contents.find(
            i => i.getFlag(MODULE_ID, 'category') === 'charm' && i.id !== owned.id
          );
          if (existing) await existing.setFlag(MODULE_ID, 'category', 'gear');
        }
        return owned.setFlag(MODULE_ID, 'category', dropCategory);
      }

      if (currentContainerId && !dropCategory) {
        await this._removeItemFromContainer(owned);
        if (Number.isFinite(targetSlotNum) && targetSlotNum >= 1) {
          await owned.setFlag(MODULE_ID, 'slot', targetSlotNum);
        }
        return owned;
      }

      if (Number.isFinite(targetSlotNum) && targetSlotNum >= 1) {
        await owned.setFlag(MODULE_ID, 'slot', targetSlotNum);
        return owned;
      }

      return owned;
    }

    const keepId = !this.actor.items.has(item.id);
    const data = item.inCompendium
      ? game.items.fromCompendium(item, { clearFolder: true, keepId })
      : item.toObject();

    if (dropCategory === 'charm') {
      const existing = this.actor.items.contents.find(
        i => i.getFlag(MODULE_ID, 'category') === 'charm'
      );
      if (existing) await existing.setFlag(MODULE_ID, 'category', 'gear');
    }

    const [created] = await Item.implementation.create([data], { parent: this.actor, keepId }) ?? [];
    if (created && dropCategory && RECLASSIFY_CATEGORIES.has(dropCategory)) {
      await created.setFlag(MODULE_ID, 'category', dropCategory);
    }
    if (created && created.getFlag(MODULE_ID, CONTAINER_ID_FLAG)) {
      await created.unsetFlag(MODULE_ID, CONTAINER_ID_FLAG);
    }
    if (created && Number.isFinite(targetSlotNum) && targetSlotNum >= 1) {
      await created.setFlag(MODULE_ID, 'slot', targetSlotNum);
    }
    return created ?? null;
  }

  async _onDropActor(event, data) {
    // Not supported — ignore actor drops
  }

  // ─── Listeners ────────────────────────────────────────────────────────────

  async _onRender(context, options) {
    await super._onRender(context, options);
    // Tag the root so GM Hub can scope live CSS updates to this actor only.
    if (this.element) this.element.dataset.actorId = this.actor.id;
    this._applyActorSettings();
    if (!this.isEditable) return;
    VellumSheetEvents.bind(this.element, this);
    this._schedulePhobiaMigration();
  }

  /**
   * Defer so we do not write documents in the middle of render.
   */
  _schedulePhobiaMigration() {
    if (this._phobiaMigrationScheduled) return;
    const text = String(getVellumData(this.actor).phobia ?? '').trim();
    if (!text) return;
    this._phobiaMigrationScheduled = true;
    setTimeout(() => this._migratePhobiaText(), 0);
  }

  /**
   * One-time: turn the old Phobia text field into a Phobia list item.
   */
  async _migratePhobiaText() {
    const text = String(getVellumData(this.actor).phobia ?? '').trim();
    if (!text) return;

    const hasPhobiaItem = this.actor.items.contents.some(
      i => i.getFlag(MODULE_ID, 'category') === 'phobia'
    );
    if (!hasPhobiaItem) {
      const validTypes = game.documentTypes?.Item?.filter(t => t !== 'base') ?? [];
      const type = validTypes[0] ?? 'item';
      await this.actor.createEmbeddedDocuments('Item', [{
        name: text,
        type,
        flags: { [MODULE_ID]: { category: 'phobia' } }
      }]);
    }
    await setVellumData(this.actor, { phobia: '' });
  }

  _applyActorSettings() {
    const el = this.element;
    if (!el) return;
    // Per-actor overrides from GM Hub take priority over global client settings
    const flags = this.actor.getFlag(MODULE_ID, 'actorSettings') ?? {};
    const glowEnabled = this.actor.getFlag(MODULE_ID, 'tokenGlow') ?? false;
    if (flags.glowColor)     el.style.setProperty('--vellum-glow-color',  flags.glowColor);
    if (flags.glowBlur   != null) el.style.setProperty('--vellum-glow-blur',   `${flags.glowBlur}px`);
    if (flags.glowSpread != null) el.style.setProperty('--vellum-glow-spread', `${flags.glowSpread}px`);
    if (flags.blessingColor) el.style.setProperty('--vellum-blessing-on', flags.blessingColor);
    const portraitGlow = glowEnabled
      ? 'drop-shadow(0 0 var(--vellum-glow-blur) var(--vellum-glow-color)) drop-shadow(0 0 var(--vellum-glow-spread) var(--vellum-glow-color))'
      : 'none';
    const portraitGlowHover = glowEnabled
      ? 'drop-shadow(0 0 calc(var(--vellum-glow-blur) * 1.6) var(--vellum-glow-color)) drop-shadow(0 0 calc(var(--vellum-glow-spread) * 1.6) var(--vellum-glow-color))'
      : 'none';
    el.style.setProperty('--vellum-portrait-glow', portraitGlow);
    el.style.setProperty('--vellum-portrait-glow-hover', portraitGlowHover);
  }

}

