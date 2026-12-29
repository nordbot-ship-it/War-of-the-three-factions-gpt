'use strict';

// Persistent world-war lifecycle and Demon Lord territory-group rules.
// This module deliberately does not resolve tactical combat; it supplies the
// authoritative permissions, clocks, settlement records, and conquest effects.
(function(root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.WarManagement = api;
})(typeof window !== 'undefined' ? window : globalThis, function() {
  const VERSION = 1;
  const WAR_PARTY_LIMIT = 10;
  const DIVINE_WAR_TURNS = 90;
  const DIVINE_GRACE_TURNS = 1;
  const DIVINE_TRUCE_TURNS = 90;
  const HUMAN_PEACE_MIN_DAYS = 90;
  const TERRITORY_GROUP_LEVEL = 5;
  const GROUP_VASSAL_GRACE_DAYS = 7;
  const TERRITORY_GROUP_REVIEW_DAYS = 30;
  const ACTIVE_EXPEDITION_STATUSES = new Set(['in_transit', 'encounter', 'arrived']);

  const list = value => Array.isArray(value) ? value : [];
  const object = value => value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  const id = value => String(value == null ? '' : value);
  const integer = (value, fallback = 0) => Number.isFinite(Number(value)) ? Math.floor(Number(value)) : fallback;
  const clamp = (value, min, max) => Math.max(min, Math.min(max, Number(value) || 0));
  const clone = value => JSON.parse(JSON.stringify(value));

  function ensure(world, currentTurn = 1) {
    if (!world || typeof world !== 'object') throw new Error('A world state is required for war management.');
    const wars = world.wars || (world.wars = {});
    wars.version = VERSION;
    wars.nextId = Math.max(1, integer(wars.nextId, 1));
    wars.records = object(wars.records);
    wars.history = list(wars.history);
    wars.declarationCooldowns = object(wars.declarationCooldowns);
    wars.lastProcessedTurn = Math.max(0, integer(wars.lastProcessedTurn, Math.max(0, integer(currentTurn, 1) - 1)));
    wars.territoryProtection = object(wars.territoryProtection);
    return wars;
  }

  function nextId(wars, prefix = 'war') {
    const result = prefix + '-' + wars.nextId;
    wars.nextId += 1;
    return result;
  }

  function currentTurnOf(world, explicit) {
    return Math.max(1, integer(explicit, integer(world?.meta?.turn, integer(world?.turn, 1))));
  }

  function findActiveWar(wars, predicate) {
    return Object.values(wars.records).find(war => war && war.status === 'active' && predicate(war)) || null;
  }

  function activeWarsForLord(world, lordId, turn) {
    const wars = ensure(world, turn);
    const key = id(lordId);
    return Object.values(wars.records).filter(war => war?.status === 'active' &&
      (war.attacker?.demonLordId === key || war.defender?.demonLordId === key) &&
      currentTurnOf(world, turn) <= war.endsTurn);
  }

  function assertNoConflictingWar(world, kind, attackerId, defenderId, turn) {
    const wars = ensure(world, turn);
    const a = id(attackerId), d = id(defenderId);
    const duplicate = findActiveWar(wars, war =>
      war.kind === kind &&
      ((war.attacker?.demonLordId === a && war.defender?.demonLordId === d) ||
       (war.attacker?.countryId === a && war.defender?.demonLordId === d) ||
       (war.attacker?.demonLordId === a && war.defender?.countryId === d)));
    if (duplicate) throw new Error('This war is already active.');
  }

  function createWar(world, data, turn) {
    const wars = ensure(world, turn);
    const record = {
      id: nextId(wars, 'war'),
      version: 1,
      status: 'active',
      kind: data.kind,
      declaredTurn: turn,
      graceUntilTurn: turn,
      startsAttackTurn: data.divine ? turn + 1 : turn,
      endsTurn: data.divine ? turn + DIVINE_WAR_TURNS - 1 : null,
      declaredDay: Math.ceil(turn / 3),
      settledTurn: null,
      attacker: clone(data.attacker),
      defender: clone(data.defender),
      divine: !!data.divine,
      protection: clone(data.protection || { attacker: false, defender: false }),
      apDisabledLordId: data.apDisabledLordId || null,
      outgoingPartyLimit: WAR_PARTY_LIMIT,
      coalition: { attackerCountryIds: list(data.attackerCountryIds).map(id), defenderCountryIds: list(data.defenderCountryIds).map(id) },
      territoryChanges: [],
      partyIdsBySide: { attacker: [], defender: [] },
      metrics: { attackerLosses: 0, defenderLosses: 0, attackerPopulationLosses: 0, defenderPopulationLosses: 0,
        territoriesCaptured: 0, territoriesLost: 0, strategicScoreAttacker: 0, strategicScoreDefender: 0 },
      offers: [],
      events: [{ turn, type: 'declared' }]
    };
    wars.records[record.id] = record;
    wars.history.unshift({ turn, type: 'war_declared', warId: record.id, kind: record.kind });
    if (wars.history.length > 250) wars.history.length = 250;
    return record;
  }

  function declareDemonLordWar(world, declaration = {}) {
    const turn = currentTurnOf(world, declaration.turn);
    const lord = declaration.declaringLord;
    const target = declaration.target;
    if (!lord || !lord.id) throw new Error('A declaring Demon Lord is required.');
    if (integer(lord.level, 1) < 10) throw new Error('A Demon Lord must be level 10 to declare divine war.');
    const lordId = id(lord.id), targetType = id(declaration.targetType || target?.type);
    if (!target || !target.id) throw new Error('A valid war target is required.');
    if (targetType !== 'demon_lord' && targetType !== 'human_country') throw new Error('Divine war can target a Demon Lord or human country.');
    if (targetType === 'demon_lord' && id(target.id) === lordId) throw new Error('A Demon Lord cannot declare war on itself.');
    const wars = ensure(world, turn);
    const until = integer(wars.declarationCooldowns[lordId] ?? lord.divineWarCooldownUntilTurn, 0);
    if (turn <= until) throw new Error('This Demon Lord is still under the divine-war declaration cooldown.');
    if (integer(lord.divineWarCooldownUntilTurn, 0) >= turn) throw new Error('This Demon Lord is still under the divine-war declaration cooldown.');
    assertNoConflictingWar(world, targetType === 'demon_lord' ? 'divine_demon_lord' : 'divine_human_country',
      lordId, id(target.id), turn);
    const kind = targetType === 'demon_lord' ? 'divine_demon_lord' : 'divine_human_country';
    const defender = targetType === 'demon_lord'
      ? { type: 'demon_lord', demonLordId: id(target.id), id: id(target.id) }
      : { type: 'human_country', countryId: id(target.id), id: id(target.id) };
    const record = createWar(world, {
      kind, divine: true,
      attacker: { type: 'demon_lord', demonLordId: lordId, id: lordId },
      defender,
      protection: targetType === 'demon_lord' ? { attacker: true, defender: true } : { attacker: true, defender: false },
      apDisabledLordId: lordId
    }, turn);
    lord.activeDivineWarId = record.id;
    lord.divineWarAPLockStartTurn = record.graceUntilTurn + 1;
    lord.divineWarAPLockUntilTurn = record.endsTurn;
    return clone(record);
  }

  function declareHumanWar(world, declaration = {}) {
    const turn = currentTurnOf(world, declaration.turn);
    const attacker = declaration.attackingCountry;
    const defender = declaration.defendingTarget;
    const kind = id(declaration.kind);
    if (!attacker?.id || !defender?.id) throw new Error('Attacking and defending participants are required.');
    if (!['human_vengeance', 'human_human'].includes(kind)) throw new Error('Invalid human war type.');
    if (id(attacker.id) === id(defender.id)) throw new Error('A country cannot declare war on itself.');
    assertNoConflictingWar(world, kind, id(attacker.id), id(defender.id), turn);
    const record = createWar(world, {
      kind, divine: false,
      attacker: { type: 'human_country', countryId: id(attacker.id), id: id(attacker.id) },
      defender: kind === 'human_vengeance'
        ? { type: 'demon_lord', demonLordId: id(defender.id), id: id(defender.id) }
        : { type: 'human_country', countryId: id(defender.id), id: id(defender.id) },
      attackerCountryIds: [attacker.id],
      defenderCountryIds: kind === 'human_human' ? [defender.id] : []
    }, turn);
    return clone(record);
  }

  function getWar(world, warId, turn) {
    return ensure(world, turn).records[id(warId)] || null;
  }

  function isWarActive(war, turn) {
    return !!war && war.status === 'active' && (war.endsTurn == null || integer(turn, 1) <= war.endsTurn);
  }

  function sideForParticipant(war, participant = {}) {
    const type = id(participant.type), participantId = id(participant.id || participant.demonLordId || participant.countryId);
    for (const side of ['attacker', 'defender']) {
      const seat = war?.[side];
      if (!seat) continue;
      if (type === 'demon_lord' && seat.type === 'demon_lord' && id(seat.demonLordId) === participantId) return side;
      if (type === 'human_country' && (seat.type === 'human_country' || war.coalition?.[side + 'CountryIds']?.length) &&
        (id(seat.countryId) === participantId || list(war.coalition?.[side + 'CountryIds']).map(id).includes(participantId))) return side;
    }
    return null;
  }

  function isWarOpponent(world, warId, attacker, target, turn) {
    const war = getWar(world, warId, turn);
    if (!isWarActive(war, turn) || integer(turn, 1) <= war.graceUntilTurn) return false;
    const attackerSide = sideForParticipant(war, attacker);
    const targetSide = sideForParticipant(war, target);
    return !!attackerSide && !!targetSide && attackerSide !== targetSide;
  }

  function isProtectedFromOutside(world, participant, turn) {
    const current = currentTurnOf(world, turn);
    const pId = id(participant.id || participant.demonLordId || participant.countryId);
    const type = id(participant.type);
    return Object.values(ensure(world, current).records).some(war => {
      if (!isWarActive(war, current) || current > war.endsTurn) return false;
      if (type === 'demon_lord' && war.protection.attacker && id(war.attacker?.demonLordId) === pId) return true;
      if (type === 'demon_lord' && war.protection.defender && id(war.defender?.demonLordId) === pId) return true;
      return false;
    });
  }

  function isBilateralTruced(world, attacker, target, turn) {
    const current = currentTurnOf(world, turn);
    const wars = ensure(world, current);
    const pair = wars.bilateralTruces || [];
    const a = id(attacker?.id || attacker?.demonLordId);
    const b = id(target?.id || target?.demonLordId);
    return pair.some(truce => current >= integer(truce.startsTurn, 1) && current <= integer(truce.untilTurn) &&
      ((id(truce.attackerLordId) === a && id(truce.defenderLordId) === b) ||
       (id(truce.attackerLordId) === b && id(truce.defenderLordId) === a)));
  }

  function canAttack(world, context = {}) {
    const turn = currentTurnOf(world, context.turn);
    const war = context.warId ? getWar(world, context.warId, turn) : null;
    const attacker = context.attacker || {};
    const target = context.target || {};
    if (war) return isWarOpponent(world, war.id, attacker, target, turn);
    if (isProtectedFromOutside(world, target, turn)) return false;
    if (isBilateralTruced(world, attacker, target, turn)) return false;
    return true;
  }

  function canRegenerateAP(world, lordId, turn) {
    const current = currentTurnOf(world, turn);
    return !Object.values(ensure(world, current).records).some(war =>
      isWarActive(war, current) && war.divine && war.apDisabledLordId === id(lordId) &&
      current > war.graceUntilTurn && current <= war.endsTurn);
  }

  function countDeployedWarParties(world, warId, side, turn) {
    const current = currentTurnOf(world, turn);
    const parties = Object.values(world?.expeditions?.parties || {});
    return parties.filter(expedition => expedition && id(expedition.warId) === id(warId) &&
      id(expedition.warSide) === id(side) && ACTIVE_EXPEDITION_STATUSES.has(id(expedition.status)) &&
      id(expedition.missionStatus) !== 'returned').length;
  }

  function canDeployWarParty(world, warId, side, turn) {
    const war = getWar(world, warId, turn);
    if (!isWarActive(war, currentTurnOf(world, turn))) return false;
    return countDeployedWarParties(world, warId, side, turn) < Math.min(WAR_PARTY_LIMIT, integer(war.outgoingPartyLimit, WAR_PARTY_LIMIT));
  }

  function registerWarParty(world, warId, side, expeditionId, turn) {
    const war = getWar(world, warId, turn);
    if (!war || !canDeployWarParty(world, warId, side, turn)) throw new Error('This war side already has ten outgoing parties deployed.');
    const expedition = world?.expeditions?.parties?.[id(expeditionId)];
    if (!expedition) throw new Error('The deployed war expedition could not be found.');
    expedition.warId = id(warId);
    expedition.warSide = id(side);
    expedition.warParty = true;
    if (!list(war.partyIdsBySide?.[side]).includes(id(expeditionId))) war.partyIdsBySide[side].push(id(expeditionId));
    return clone(expedition);
  }

  function addCoalitionCountry(world, warId, side, countryId, turn) {
    const war = getWar(world, warId, turn);
    const key = id(countryId);
    if (!war || war.status !== 'active') throw new Error('The war is not active.');
    if (!['attacker', 'defender'].includes(side)) throw new Error('Invalid war coalition side.');
    const listKey = side + 'CountryIds';
    const countries = list(war.coalition[listKey]);
    if (!countries.includes(key)) countries.push(key);
    war.coalition[listKey] = countries;
    war.events.push({ turn: currentTurnOf(world, turn), type: 'coalition_joined', side, countryId: key });
    return clone(war);
  }

  function addWarMetrics(world, warId, changes = {}, turn) {
    const war = getWar(world, warId, turn);
    if (!war || war.status !== 'active') return null;
    for (const [key, value] of Object.entries(changes)) {
      if (Object.prototype.hasOwnProperty.call(war.metrics, key)) war.metrics[key] = Math.max(0, Number(war.metrics[key]) + Number(value || 0));
    }
    return clone(war.metrics);
  }

  function sideStrength(metrics, side) {
    return Math.max(0, Number(metrics?.['strategicScore' + side[0].toUpperCase() + side.slice(1)]) || 0);
  }

  function whitePeaceAcceptanceScore(war, side, offer) {
    const ownLosses = Number(war.metrics?.[side + 'Losses']) || 0;
    const other = side === 'attacker' ? 'defender' : 'attacker';
    const enemyLosses = Number(war.metrics?.[other + 'Losses']) || 0;
    const ownStrength = sideStrength(war.metrics, side);
    const enemyStrength = sideStrength(war.metrics, other);
    const leading = ownStrength > enemyStrength && ownLosses <= enemyLosses;
    let score = 50;
    if (offer?.borderSettlement === 'restore_original') score += side === 'defender' ? 8 : 0;
    if (offer?.borderSettlement === 'retain_captured') score += leading ? 28 : (side === 'attacker' ? -18 : -12);
    if (!leading && offer?.borderSettlement === 'restore_original') score += 34;
    if (leading && offer?.borderSettlement === 'retain_captured') score += 34;
    score += Math.min(25, Math.max(0, (ownLosses - enemyLosses) * 0.15));
    const offerCurrency=String(offer?.currency||"gold"),offerAmount=Math.max(0,Number(offer?.amount??offer?.gold)||0);
    const offerGoldValue=offerAmount*({gold:1,silver:.01,copper:.00001}[offerCurrency]||0);
    score += Math.min(20, offerGoldValue / 1000);
    score += Math.min(15, Number(offer?.intelligence) * 0.15);
    if (list(offer?.partyIds).length) score += 12;
    return clamp(score, 0, 100);
  }

  function offerWhitePeace(world, warId, fromSide, offer = {}, turn) {
    const war = getWar(world, warId, turn);
    const current = currentTurnOf(world, turn);
    if (!war || war.kind !== 'human_human' || war.status !== 'active') throw new Error('White peace offers are available only during human-human wars.');
    if (current - war.declaredTurn < HUMAN_PEACE_MIN_DAYS * 3) throw new Error('White peace cannot be concluded before ninety days of war.');
    if (!['attacker', 'defender'].includes(fromSide)) throw new Error('Invalid peace-offer side.');
    if (!['restore_original', 'retain_captured'].includes(offer.borderSettlement)) throw new Error('Choose an explicit border settlement.');
    const currency=String(offer.currency||"gold");
    if(!["gold","silver","copper"].includes(currency))throw new Error("Peace concessions must use gold, silver, or copper.");
    const amount=Math.max(0,Math.floor(Number(offer.amount??offer.gold)||0));
    if (Number(offer.gold) < 0 || Number(offer.amount)<0 || Number(offer.intelligence) < 0) throw new Error('Peace concessions cannot be negative.');
    const record = { id: nextId(ensure(world, current), 'peace'), fromSide, toSide: fromSide === 'attacker' ? 'defender' : 'attacker',
      borderSettlement: offer.borderSettlement, currency, amount, gold: currency==="gold"?amount:0,
      intelligence: Math.max(0, Number(offer.intelligence) || 0), partyIds: list(offer.partyIds).map(id),
      offeredTurn: current, status: 'pending' };
    war.offers.push(record);
    war.events.push({ turn: current, type: 'white_peace_offered', offerId: record.id, fromSide });
    return clone(record);
  }

  const CURRENCY_VALUE_COPPER={gold:100000,silver:1000,copper:1};
  function countryCurrencyKey(country,currency){
    const primary=currency==="gold"?"intelTreasury":currency==="silver"?"intelSilver":"intelCopper";
    if(Object.prototype.hasOwnProperty.call(country,primary))return {container:country,key:primary};
    if(currency==="gold"&&Number.isFinite(Number(country.gold)))return {container:country,key:"gold"};
    if(country.resources&&Object.prototype.hasOwnProperty.call(country.resources,currency))return {container:country.resources,key:currency};
    if(currency==="gold"&&Number.isFinite(Number(country.raidTreasury)))return {container:country,key:"raidTreasury"};
    return {container:country,key:primary};
  }
  function countryCurrencyBalance(country,currency){
    const ref=countryCurrencyKey(country,currency);return Math.max(0,Math.floor(Number(ref.container?.[ref.key])||0));
  }
  function setCountryCurrency(country,currency,value){
    const ref=countryCurrencyKey(country,currency);ref.container[ref.key]=Math.max(0,Math.floor(Number(value)||0));
  }
  function convertCountryCurrency(country,from,to,amount){
    const fromValue=CURRENCY_VALUE_COPPER[from],toValue=CURRENCY_VALUE_COPPER[to];
    if(!fromValue||!toValue||from===to)throw new Error("Choose two different currencies.");
    const requested=Math.max(0,Math.floor(Number(amount)||0));
    if(requested<1||requested>countryCurrencyBalance(country,from))throw new Error("The offering country cannot afford that currency conversion.");
    const targetAmount=Math.floor(requested*fromValue/toValue);
    if(targetAmount<1)throw new Error("There is not enough currency to convert.");
    const sourceUsed=targetAmount*toValue/fromValue;
    if(!Number.isInteger(sourceUsed))throw new Error("The currency conversion requires whole coins.");
    setCountryCurrency(country,from,countryCurrencyBalance(country,from)-sourceUsed);
    setCountryCurrency(country,to,countryCurrencyBalance(country,to)+targetAmount);
    return targetAmount;
  }
  function ensureCountryCurrency(country,currency,amount){
    const required=Math.max(0,Math.floor(Number(amount)||0));
    if(countryCurrencyBalance(country,currency)>=required)return true;
    let deficit=required-countryCurrencyBalance(country,currency);
    if(currency==="gold"){
      const needSilver=deficit*100;
      const fromCopper=Math.min(Math.max(0,needSilver-countryCurrencyBalance(country,"silver")),Math.floor(countryCurrencyBalance(country,"copper")/1000));
      if(fromCopper>0)convertCountryCurrency(country,"copper","silver",fromCopper*1000);
      if(countryCurrencyBalance(country,"silver")<needSilver)return false;
      convertCountryCurrency(country,"silver","gold",needSilver);
    }else if(currency==="silver"){
      const fromCopper=Math.min(deficit,Math.floor(countryCurrencyBalance(country,"copper")/1000));
      if(fromCopper){convertCountryCurrency(country,"copper","silver",fromCopper*1000);deficit-=fromCopper;}
      if(deficit>0){const goldNeeded=Math.ceil(deficit/100);if(countryCurrencyBalance(country,"gold")<goldNeeded)return false;convertCountryCurrency(country,"gold","silver",goldNeeded);}
    }else{
      const fromSilver=Math.min(deficit,countryCurrencyBalance(country,"silver")*1000);
      if(fromSilver){const used=Math.ceil(fromSilver/1000);convertCountryCurrency(country,"silver","copper",used);deficit-=used*1000;}
      if(deficit>0){const goldNeeded=Math.ceil(deficit/100000);if(countryCurrencyBalance(country,"gold")<goldNeeded)return false;convertCountryCurrency(country,"gold","copper",goldNeeded);}
    }
    return countryCurrencyBalance(country,currency)>=required;
  }
  function transferPeaceCurrency(fromCountry,toCountry,currency,amount){
    const value=Math.max(0,Math.floor(Number(amount)||0));
    if(!value)return 0;
    if(!fromCountry||!toCountry)throw new Error("Both country records are required for a currency concession.");
    if(!Object.prototype.hasOwnProperty.call(CURRENCY_VALUE_COPPER,currency))throw new Error("Choose gold, silver, or copper for the peace concession.");
    if(!ensureCountryCurrency(fromCountry,currency,value))throw new Error("The offering country does not have enough currency value for this peace concession.");
    setCountryCurrency(fromCountry,currency,countryCurrencyBalance(fromCountry,currency)-value);
    setCountryCurrency(toCountry,currency,countryCurrencyBalance(toCountry,currency)+value);
    return value;
  }
  function transferPeaceGold(fromCountry,toCountry,amount){
    return transferPeaceCurrency(fromCountry,toCountry,"gold",amount);
  }
  function peaceOfferCurrency(offer){
    const currency=String(offer?.currency||"gold");
    const amount=Math.max(0,Math.floor(Number(offer?.amount??(currency==="gold"?offer?.gold:0))||0));
    return {currency,amount};
  }

  function transferPeaceIntelligence(fromCountry, toCountry, amount) {
    const value = Math.max(0, Number(amount) || 0);
    if (!value) return 0;
    if (!fromCountry || !toCountry) throw new Error('Both country records are required for an intelligence concession.');
    if ((Number(fromCountry.intelligence) || 0) < value) throw new Error('The offering country does not have enough intelligence for this peace concession.');
    fromCountry.intelligence = Math.max(0, Number(fromCountry.intelligence) - value);
    toCountry.intelligence = Math.max(0, Number(toCountry.intelligence) || 0) + value;
    return value;
  }

  function transferPeaceParty(registry, partyId, fromCountryId, toCountryId, options = {}) {
    const party = registry?.parties?.[id(partyId)];
    const from = registry?.countries?.[id(fromCountryId)];
    const to = registry?.countries?.[id(toCountryId)];
    if (!party || !from || !to || id(party.countryId) !== id(fromCountryId)) throw new Error('The offered adventurer party is not owned by the offering country.');
    if (party.status && party.status !== 'active') throw new Error('Only an active adventurer party can be transferred in a peace agreement.');
    if (party.worldRaidExpeditionId || party.worldRaidOperationId || party.raidMissionId || party.intelMissionId) {
      throw new Error('An expedition or mission party cannot be transferred before it returns.');
    }
    const memberIds = list(party.memberIds).map(id);
    const members = memberIds.map(memberId => registry.adventurers?.[memberId] || registry.governmentHeads?.[memberId]).filter(Boolean);
    if (members.length !== memberIds.length) throw new Error('Every party member must be present to transfer this party.');
    from.partyIds = list(from.partyIds).filter(value => id(value) !== id(party.id));
    to.partyIds = list(to.partyIds);
    if (!to.partyIds.map(id).includes(id(party.id))) to.partyIds.push(id(party.id));
    from.adventurerIds = list(from.adventurerIds).filter(value => !memberIds.includes(id(value)));
    to.adventurerIds = list(to.adventurerIds);
    for (const member of members) {
      if (!to.adventurerIds.map(id).includes(id(member.id))) to.adventurerIds.push(member.id);
      member.countryId = to.id;
      member.country = to.name;
    }
    const count = members.length;
    from.currentPopulation = Math.max(0, Number(from.currentPopulation) - count);
    from.activePopulation = Math.max(0, Number(from.activePopulation) - count);
    from.activeAdventurerCount = Math.max(0, Number(from.activeAdventurerCount) - count);
    to.currentPopulation = Math.max(0, Number(to.currentPopulation) || 0) + count;
    to.activePopulation = Math.max(0, Number(to.activePopulation) || 0) + count;
    to.activeAdventurerCount = Math.max(0, Number(to.activeAdventurerCount) || 0) + count;
    party.countryId = to.id;
    party.country = to.name;
    if(typeof options.onPartyTransferred==="function")options.onPartyTransferred(party,to,from);
    return { partyId: id(party.id), memberIds, fromCountryId: id(from.id), toCountryId: id(to.id) };
  }

  function validatePeaceConcessions(war, offer, options = {}) {
    const proposerSide = offer.fromSide;
    const recipientSide = proposerSide === 'attacker' ? 'defender' : 'attacker';
    const registry = options.registry || null;
    const countries = options.countries || registry?.countries || {};
    const fromId = id(war[proposerSide]?.countryId);
    const toId = id(war[recipientSide]?.countryId);
    const from = countries[fromId], to = countries[toId];
    const money=peaceOfferCurrency(offer);
    if ((money.amount > 0 || Number(offer.intelligence) > 0 || list(offer.partyIds).length) && (!from || !to)) {
      throw new Error('Both countries must be present to apply peace concessions.');
    }
    if (money.amount > 0 && (!Object.prototype.hasOwnProperty.call(CURRENCY_VALUE_COPPER,money.currency)||
      !ensureCountryCurrency(clone(from),money.currency,money.amount))) {
      throw new Error('The offering country does not have enough currency value for this peace concession.');
    }
    if (Number(offer.intelligence) > 0 && (Number(from.intelligence) || 0) < Number(offer.intelligence)) {
      throw new Error('The offering country does not have enough intelligence for this peace concession.');
    }
    const seen = new Set();
    for (const partyId of list(offer.partyIds).map(id)) {
      if (seen.has(partyId)) throw new Error('A peace offer cannot transfer the same party more than once.');
      seen.add(partyId);
      const party = registry?.parties?.[partyId];
      if (!party || id(party.countryId) !== fromId) throw new Error('The offered adventurer party is not owned by the offering country.');
      if (party.status && party.status !== 'active') throw new Error('Only an active adventurer party can be transferred in a peace agreement.');
      if (party.worldRaidExpeditionId || party.worldRaidOperationId || party.raidMissionId || party.intelMissionId) {
        throw new Error('An expedition or mission party cannot be transferred before it returns.');
      }
      const memberIds = list(party.memberIds).map(id);
      if (memberIds.some(memberId => !registry.adventurers?.[memberId] && !registry.governmentHeads?.[memberId])) {
        throw new Error('Every party member must be present to transfer this party.');
      }
    }
    return true;
  }

  function applyPeaceConcessions(war, offer, options = {}) {
    if (offer.concessionsApplied) throw new Error('Peace concessions have already been applied.');
    validatePeaceConcessions(war, offer, options);
    const proposerSide = offer.fromSide;
    const recipientSide = proposerSide === 'attacker' ? 'defender' : 'attacker';
    const registry = options.registry || null;
    const countries = options.countries || registry?.countries || {};
    const fromId = id(war[proposerSide]?.countryId);
    const toId = id(war[recipientSide]?.countryId);
    const from = countries[fromId], to = countries[toId];
    const money=peaceOfferCurrency(offer);
    const applied = { gold: 0, silver: 0, copper: 0, currency: money.currency, amount: 0, intelligence: 0, parties: [] };
    if (money.amount > 0) {
      applied.amount=transferPeaceCurrency(from,to,money.currency,money.amount);
      applied[money.currency]=applied.amount;
      if(money.currency==="gold")applied.gold=applied.amount;
    }
    if (Number(offer.intelligence) > 0) applied.intelligence = transferPeaceIntelligence(from, to, offer.intelligence);
    for (const partyId of list(offer.partyIds)) {
      applied.parties.push(transferPeaceParty(registry, partyId, fromId, toId, options));
    }
    offer.concessionsApplied = true;
    offer.appliedConcessions = applied;
    return applied;
  }

  function respondWhitePeace(world, warId, offerId, side, accept, turn, options = {}) {
    const war = getWar(world, warId, turn);
    const current = currentTurnOf(world, turn);
    if (!war || war.status !== 'active' || war.kind !== 'human_human') throw new Error('No active human-human war exists.');
    if (current - war.declaredTurn < HUMAN_PEACE_MIN_DAYS * 3) throw new Error('White peace cannot be concluded before ninety days of war.');
    const offer = war.offers.find(item => item.id === id(offerId) && item.status === 'pending');
    if (!offer || offer.toSide !== side) throw new Error('This peace offer is not awaiting this side.');
    if (accept) {
      // Validate and apply all concessions before changing offer/war status. A failed
      // transfer leaves the offer pending and cannot partially settle the war.
      applyPeaceConcessions(war, offer, options);
      offer.respondedTurn = current;
      offer.accepted = true;
      offer.status = 'accepted';
      war.peaceSettlement = clone(offer);
      war.result = 'white_peace';
      applyTerritorySettlement(world, war, options);
      war.status = 'settled';
      war.settledTurn = current;
      war.events.push({ turn: current, type: 'white_peace_accepted', offerId: offer.id });
    } else {
      offer.respondedTurn = current;
      offer.accepted = false;
      offer.status = 'rejected';
      war.events.push({ turn: current, type: 'white_peace_rejected', offerId: offer.id });
    }
    return clone(war);
  }

  function calculateWarSideStrength(country = {}, parties = [], context = {}) {
    const population = Math.max(0, Number(country.currentPopulation ?? country.population?.total) || 0);
    const wealth = clamp(country.wealth ?? country.economy?.wealth ?? country.resources?.wealth ?? 50, 0, 100);
    const intelligence = clamp(country.intelligence ?? country.statistics?.intelligence ?? country.technology?.intelligence ?? 0, 0, 100);
    const militaryExperience = clamp(country.militaryExperience ?? country.military?.experience ?? 0, 0, 100);
    const infrastructure = clamp(country.militaryInfrastructure ?? country.infrastructure ?? 0, 0, 100);
    const manpower = Math.sqrt(population) * (0.35 + wealth / 180) * (0.5 + intelligence / 200) *
      (0.75 + militaryExperience / 400) * (0.8 + infrastructure / 500);
    const adventurerPower = list(parties).reduce((sum, party) => sum + Math.max(0, Number(party.power ?? party.militaryPower ?? party.rankScore) || 0), 0);
    const terrainBonus = Math.max(0, Number(context.terrainBonus) || 0);
    return manpower + adventurerPower + terrainBonus;
  }

  function resolveUrbanAssault(world, options = {}) {
    const site = options.site;
    const country = options.ownerCountry;
    if (!site || typeof site !== 'object') throw new Error('A settlement site is required for an urban assault.');
    if (!country || typeof country !== 'object') throw new Error('The settlement owning country is required.');
    const feature = id(site.feature || site.settlementType || site.type).toLowerCase();
    if (!['city', 'town', 'port', 'castle', 'capital'].includes(feature) &&
        !['city', 'town', 'port', 'castle', 'capital'].includes(id(options.feature).toLowerCase())) {
      throw new Error('Urban assault requires a city, town, port, castle, or capital settlement.');
    }
    if (options.attackerWon !== true) return { status: 'defended', populationCasualties: 0, territoryChanged: false };
    const choice = id(options.choice);
    if (!['destroy', 'occupy', 'leave'].includes(choice)) throw new Error('Choose whether to destroy, occupy, or leave the settlement.');
    const settlementPopulation = Math.max(0, Number(site.population ?? site.settlementPopulation) || 0);
    const battleCasualties = Math.min(settlementPopulation, Math.max(0, integer(
      options.battlePopulationCasualties ?? options.battleReport?.populationCasualties, 0)));
    let additionalDestructionCasualties = 0;
    if (choice === 'destroy') {
      if (options.populationCasualties != null) {
        additionalDestructionCasualties = Math.max(0, integer(options.populationCasualties));
      } else if (options.casualtyFraction != null) {
        additionalDestructionCasualties = Math.ceil(
          Math.max(0, settlementPopulation - battleCasualties) * clamp(options.casualtyFraction, 0, 1));
      } else {
        throw new Error('A casualty count or explicit settlement casualty fraction is required to destroy a settlement.');
      }
    }
    const totalRequestedCasualties = Math.min(settlementPopulation, battleCasualties + additionalDestructionCasualties);
    const accounting = totalRequestedCasualties
      ? recordPopulationCasualties(country, totalRequestedCasualties, options.registry)
      : { applied: 0 };
    const populationCasualties = accounting.applied;
    const siteCasualties = Math.min(settlementPopulation, populationCasualties);
    site.population = Math.max(0, settlementPopulation - siteCasualties);
    site.settlementPopulation = site.population;
    const remainingPopulation = site.population;
    if (choice === 'destroy') {
      site.destroyed = true;
      site.infrastructureDestroyed = true;
      site.resourceImpact = 0;
      site.xpZone = false;
    }
    if (choice === 'leave') {
      return { status: 'won_left', populationCasualties, remainingPopulation, territoryChanged: false };
    }
    const shouldClaim = options.claimTerritory === true || choice === 'occupy';
    if (!shouldClaim) return { status: 'destroyed_left', populationCasualties, remainingPopulation, territoryChanged: false };
    const territoryId = id(site.tileId || site.territoryId || options.territoryId);
    if (!territoryId) throw new Error('The settlement territory ID is required to claim it.');
    const previousOwner = id(world?.countries?.territoryCountry?.[territoryId] || country.id);
    const previousAlignment = String(world?.owners?.[territoryId] || 'neutral');
    const demonLordId = id(options.claimingDemonLordId);
    if (demonLordId) {
      // Country sovereignty remains distinct from Demon Lord alignment/occupation.
      // A captured purple tile can still remain inside its former country's economic atlas.
      world.owners = world.owners || {};
      world.owners[territoryId] = 'chaos';
      world.territoryDemonLordOwners = object(world.territoryDemonLordOwners);
      world.territoryDemonLordOwners[territoryId] = demonLordId;
      const lord = options.demonLordRecord;
      if (lord) {
        lord.territoryIds = [...new Set([...list(lord.territoryIds).map(id), territoryId])];
        lord.territoryCount = lord.territoryIds.length;
        lord.territoryGroups = ensureTerritoryGroups(lord);
        lord.territoryGroups[0].territoryIds = [...new Set([...lord.territoryGroups[0].territoryIds, territoryId])];
      }
      site.ownerDemonLordId = demonLordId;
      site.ownerFaction = 'chaos';
      site.ownerCountryId = country.id;
    } else {
      setTerritoryCountryOwner(world, territoryId, country.id, previousAlignment, options.registry);
      site.ownerCountryId = id(country.id);
    }
    site.occupied = true;
    return { status: choice === 'destroy' ? 'destroyed_claimed' : 'occupied', populationCasualties,
      remainingPopulation, territoryChanged: true, territoryId, fromOwnerId: previousOwner,
      toOwnerId: demonLordId || id(country.id), toAlignment: demonLordId ? 'chaos' : previousAlignment,
      claimingDemonLordId: demonLordId || null };
  }

  function resolveHumanHumanWar(world, warId, result = {}, turn) {
    const war = getWar(world, warId, turn);
    if (!war || war.kind !== 'human_human' || war.status !== 'active') throw new Error('The requested human-human war is not active.');
    const current = currentTurnOf(world, turn);
    const attacker = Number(result.attackerStrength ?? war.metrics.strategicScoreAttacker) || 0;
    const defender = Number(result.defenderStrength ?? war.metrics.strategicScoreDefender) || 0;
    const lossesA = Number(result.attackerLosses ?? war.metrics.attackerLosses) || 0;
    const lossesD = Number(result.defenderLosses ?? war.metrics.defenderLosses) || 0;
    war.metrics.strategicScoreAttacker = attacker;
    war.metrics.strategicScoreDefender = defender;
    const eliminated = result.eliminatedSide || null;
    if (eliminated) {
      war.result = eliminated === 'attacker' ? 'defender_victory' : 'attacker_victory';
    } else if (result.decisiveWinner === 'attacker') {
      war.result = 'attacker_victory';
    } else if (result.decisiveWinner === 'defender') {
      war.result = 'defender_victory';
    } else if (attacker > defender * 1.18 && lossesA <= lossesD * 1.2) {
      war.result = 'attacker_victory';
    } else if (defender > attacker * 1.18 && lossesD <= lossesA * 1.2) {
      war.result = 'defender_victory';
    } else {
      // Ninety days only makes mutual negotiation available. It never settles a
      // human-human war automatically or bypasses the opponent's response.
      return { status: 'active', result: null,
        peaceEligible: current - war.declaredTurn >= HUMAN_PEACE_MIN_DAYS * 3 };
    }
    applyTerritorySettlement(world, war, { registry: result.registry });
    war.status = 'settled';
    war.settledTurn = current;
    war.events.push({ turn: current, type: 'war_resolved', result: war.result });
    return clone(war);
  }

  function recordTerritoryChange(world, warId, change = {}, turn) {
    const war = getWar(world, warId, turn);
    if (!war || war.status !== 'active') throw new Error('The war is not active.');
    const entry = { territoryId: id(change.territoryId), fromOwnerId: change.fromOwnerId == null ? null : id(change.fromOwnerId),
      toOwnerId: change.toOwnerId == null ? null : id(change.toOwnerId), fromAlignment: change.fromAlignment || null,
      toAlignment: change.toAlignment || null, turn: currentTurnOf(world, turn), settled: false };
    if (!entry.territoryId) throw new Error('A territory ID is required.');
    war.territoryChanges.push(entry);
    war.metrics.territoriesCaptured += 1;
    war.events.push({ turn: entry.turn, type: 'territory_captured', territoryId: entry.territoryId });
    return clone(entry);
  }

  function setTerritoryCountryOwner(world, territoryId, countryId, alignment = null, registryOverride = null) {
    const atlas = world?.countries;
    const tileId = id(territoryId), ownerId = id(countryId);
    if (!atlas?.territoryCountry || !tileId || !ownerId) return false;
    const previousOwner = id(atlas.territoryCountry[tileId]);
    atlas.territoryCountry[tileId] = ownerId;
    const countries = list(atlas.countries);
    for (const country of countries) {
      country.territoryIds = list(country.territoryIds).filter(value => id(value) !== tileId);
      if (id(country.id) === ownerId && !country.territoryIds.map(id).includes(tileId)) country.territoryIds.push(tileId);
    }
    const registry = registryOverride || world?.order?.namedAdventurers;
    if (registry?.countries) {
      const source = registry.countries[previousOwner];
      const target = registry.countries[ownerId];
      if (source && source !== target) source.territoryIds = list(source.territoryIds).filter(value => id(value) !== tileId);
      if (target && !list(target.territoryIds).map(id).includes(tileId)) {
        target.territoryIds = list(target.territoryIds);
        target.territoryIds.push(tileId);
      }
    }
    if (alignment != null) {
      world.owners = world.owners || {};
      world.owners[tileId] = String(alignment);
    }
    return true;
  }

  function isTerritoryProtected(world, territoryId, day) {
    const protectedUntil = integer(world?.wars?.territoryProtection?.[id(territoryId)], 0);
    return protectedUntil > 0 && Math.max(1, integer(day, 1)) < protectedUntil;
  }

  function applyTerritorySettlement(world, war, options = {}) {
    const atlas = world?.countries;
    const ownership = atlas?.territoryCountry;
    if (!ownership) return [];
    const applied = [];
    for (const change of war.territoryChanges) {
      if (change.settled) continue;
      if (war.kind === 'human_human' && war.result === 'white_peace' && war.peaceSettlement?.borderSettlement === 'restore_original') {
        setTerritoryCountryOwner(world, change.territoryId, change.fromOwnerId, change.fromAlignment || 'neutral', options.registry);
      } else if (change.toOwnerId) {
        setTerritoryCountryOwner(world, change.territoryId, change.toOwnerId, change.toAlignment || 'neutral', options.registry);
      }
      change.settled = true;
      applied.push(change.territoryId);
    }
    return applied;
  }

  function settleWar(world, war, turn, options = {}) {
    if (!war || war.status !== 'active') return war;
    const current = currentTurnOf(world, turn);
    if (war.divine && current < war.endsTurn && !options.force) return war;
    war.status = 'settled';
    war.settledTurn = current;
    war.result = options.result || war.result || 'expired';
    if (war.kind === 'divine_demon_lord' && war.attacker?.demonLordId && war.defender?.demonLordId) {
      const attackerAlive = options.attackerAlive !== false;
      const defenderAlive = options.defenderAlive !== false;
      if (attackerAlive && defenderAlive) {
        war.truceUntilTurn = current + DIVINE_TRUCE_TURNS;
        world.wars.bilateralTruces = list(world.wars.bilateralTruces);
        world.wars.bilateralTruces.push({ attackerLordId: war.attacker.demonLordId, defenderLordId: war.defender.demonLordId, startsTurn: current + 1, untilTurn: war.truceUntilTurn, warId: war.id });
      }
    }
    if (war.divine && war.apDisabledLordId) {
      world.wars.declarationCooldowns[war.apDisabledLordId] = current + DIVINE_TRUCE_TURNS;
      if (options.declaringLord) {
        options.declaringLord.divineWarCooldownUntilTurn = current + DIVINE_TRUCE_TURNS;
        delete options.declaringLord.activeDivineWarId;
      }
    }
    applyTerritorySettlement(world, war, options);
    war.events.push({ turn: current, type: 'war_settled', result: war.result });
    world.wars.history.unshift({ turn: current, type: 'war_settled', warId: war.id, result: war.result });
    return clone(war);
  }

  function processTurn(world, turn, callbacks = {}) {
    const current = currentTurnOf(world, turn);
    const wars = ensure(world, current);
    const settled = [];
    for (const war of Object.values(wars.records)) {
      if (!war || war.status !== 'active') continue;
      if (war.divine) {
        const attackerLord = war.attacker?.type === 'demon_lord'
          ? callbacks.getLord?.(war.attacker.demonLordId) : null;
        const defenderLord = war.defender?.type === 'demon_lord'
          ? callbacks.getLord?.(war.defender.demonLordId) : null;
        const isEliminated = lord => !!lord && (
          ['dead', 'defeated', 'eliminated', 'destroyed'].includes(id(lord.status).toLowerCase()) ||
          Number(lord.territoryCount) === 0 && Array.isArray(lord.territoryIds) && lord.territoryIds.length === 0
        );
        const attackerAlive = !isEliminated(attackerLord) && war.attackerEliminated !== true;
        const defenderAlive = !isEliminated(defenderLord) && war.defenderEliminated !== true;
        const eliminatedEarly = !attackerAlive || !defenderAlive;
        const expired = current >= war.endsTurn;
        if (eliminatedEarly || expired) {
          const evaluated = typeof callbacks.evaluateDivineWar === 'function'
            ? callbacks.evaluateDivineWar(clone(war)) : null;
          const outcome = evaluated || {};
          const result = outcome.result || (!attackerAlive ? 'attacker_eliminated' :
            !defenderAlive ? 'defender_eliminated' : 'time_expired');
          settled.push(settleWar(world, war, current, {
            result,
            attackerAlive: outcome.attackerAlive ?? attackerAlive,
            defenderAlive: outcome.defenderAlive ?? defenderAlive,
            declaringLord: callbacks.getLord?.(war.apDisabledLordId),
            force: eliminatedEarly
          }));
        }
      }
      if (war.kind === 'human_vengeance') {
        const outcome = typeof callbacks.evaluateVengeanceWar === 'function' ? callbacks.evaluateVengeanceWar(clone(war)) : null;
        if (outcome?.end) settled.push(settleWar(world, war, current, { result: outcome.result || 'strategic_withdrawal', force: true }));
      }
    }
    wars.lastProcessedTurn = Math.max(wars.lastProcessedTurn, current);
    return { turn: current, settled };
  }

  function scaleNumericTree(value, multiplier) {
    if (typeof value === 'number' && Number.isFinite(value)) return value * multiplier;
    if (Array.isArray(value)) return value.map(item => scaleNumericTree(item, multiplier));
    if (value && typeof value === 'object') {
      const result = {};
      for (const [key, child] of Object.entries(value)) result[key] = scaleNumericTree(child, multiplier);
      return result;
    }
    return value;
  }

  function applyOrderHomelandDefense(combatant, alignment = 'order') {
    const result = clone(combatant || {});
    if (String(alignment).toLowerCase() !== 'order') return result;
    const multiplier = 2;
    const numericFields = [
      'level','hp','maxHp','maxHP','baseMaxHp','stamina','maxStamina','mana','maxMana',
      'damage','baseDamage','baseSpellDamage','defense','defence','armor','speed','range',
      'power','magic','knowledge','creation','alchemy','statPoints','sp',
      'physicalResistance','magicalResistance','physicalBlock','magicalBlock','block'
    ];
    for (const field of numericFields) {
      if (Number.isFinite(Number(result[field])) && result[field] !== null && result[field] !== '') {
        result[field] = Number(result[field]) * multiplier;
      }
    }
    for (const field of ['baseStats','stats','statInvestment','statProgress','attributes','resistances']) {
      if (result[field] && typeof result[field] === 'object') result[field] = scaleNumericTree(result[field], multiplier);
    }
    result.homelandDefenseMultiplier = multiplier;
    result.homelandDefenseAlignment = 'order';
    return result;
  }

  function recordPopulationCasualties(country, casualties, registry = null) {
    if (!country || typeof country !== 'object') throw new Error('A country record is required.');
    const amount = Math.max(0, integer(casualties, 0));
    const current = Math.max(0, Number(country.currentPopulation ?? country.startingPopulation) || 0);
    const applied = Math.min(current, amount);
    country.currentPopulation = current - applied;
    country.populationLost = Math.max(0, Number(country.populationLost) || 0) + applied;
    const reserveBefore = Math.max(0, Number(country.reservePopulation) || 0);
    const reserveLost = Math.min(reserveBefore, applied);
    if (country.reservePopulation != null) country.reservePopulation = reserveBefore - reserveLost;
    if (registry && Number.isFinite(Number(registry.totalPopulation))) {
      registry.totalPopulation = Math.max(0, Number(registry.totalPopulation) - applied);
    }
    if (registry && Number.isFinite(Number(registry.totalReserves))) {
      registry.totalReserves = Math.max(0, Number(registry.totalReserves) - reserveLost);
    }
    return { requested: amount, applied, reserveLost, remainingPopulation: country.currentPopulation };
  }

  function surrenderedDemonLordRace(lord) {
    const raw = String(lord?.activeRace || lord?.assignedRace || lord?.identity?.assignedRace ||
      lord?.identity?.race || lord?.race || "").trim().toLowerCase().replace(/[ -]/g, "_");
    const race = raw === "vampire" ? "vampiric" : raw;
    const display = race === "vampiric" ? "Vampire" :
      race.split("_").map(part => part ? part[0].toUpperCase() + part.slice(1) : "").join(" ");
    return { race, display };
  }

  function surrenderedLordVassalRecord(lord, victor, groupId, territoryId, offerId) {
    const { race, display } = surrenderedDemonLordRace(lord);
    if (!race || race === "demon_lord" || race === "unassigned") {
      throw new Error("The surrendering Demon Lord must have an assigned race before becoming a Vassal.");
    }
    const record = {
      ...clone(lord),
      id: id(lord.id),
      name: String(lord.name || ("A-rank " + display)),
      race,
      species: display,
      raceFamily: race,
      rank: "A",
      overallRank: "A",
      level: Math.max(1, integer(lord.level, 1)),
      status: "loyal",
      method: "demon_lord_surrender",
      isVassal: true,
      isDemonLord: false,
      isRivalDemonLord: false,
      covert: false,
      sourceDemonLordId: id(lord.id),
      surrenderedToDemonLordId: id(victor.id),
      ownerDemonLordId: id(victor.id),
      surrenderOfferId: id(offerId),
      territoryGroupId: id(groupId),
      stationTerritoryId: id(territoryId),
      assignedTerritoryId: id(territoryId),
      isTerritoryOverseer: true,
      stackUnitId: null,
      stackGroupId: null,
      leadsStack: false,
      orders: "guard",
      xpProgressionType: "vassal"
    };
    for (const key of [
      "assignedRace", "assignedRaceDefinitionId", "assignedRacePending", "activeRace",
      "activeCreatureDefinitionId", "activeElementalAffinity", "creatureDefinitionId",
      "territoryIds", "territoryCount", "territoryGroups", "territoryGroupsUnlocked",
      "homeTerritoryId", "tileId", "armies", "members", "units", "vassals", "prisoners",
      "prisonerHistory", "prisonerSystem", "resources", "dungeon", "scheduler",
      "currentExpeditionId", "activeExpeditionId", "expeditionId", "raidPartyMemberIds",
      "warPartyMemberIds", "cohortId", "subCohortId", "worldRaidState", "simulationState",
      "isRivalDemonLord"
    ]) delete record[key];
    return record;
  }

  function demotedFormerVassalUnit(vassal, proxy, victorId, groupId, defaultTerritoryId) {
    const source = { ...clone(vassal || {}), ...clone(proxy || {}) };
    const vassalId = id(vassal?.id || proxy?.vassalId || proxy?.id);
    const unitId = id(proxy?.id || ("vassal-unit-" + vassalId));
    const terminal = ["dead", "defeated", "captured", "released", "absorbed", "inactive"];
    const sourceStatus = id(proxy?.status || (vassal?.status === "loyal" ? "active" : vassal?.status || "active")).toLowerCase();
    const status = terminal.includes(sourceStatus) ? sourceStatus :
      (sourceStatus === "injured" ? "active" : "active");
    const unit = {
      ...source,
      id: unitId,
      name: String(vassal?.name || proxy?.name || "Former Vassal"),
      race: String(vassal?.race || proxy?.race || "human"),
      rank: String(proxy?.rank || vassal?.rank || "F"),
      overallRank: String(proxy?.overallRank || vassal?.overallRank || vassal?.rank || "F"),
      unitKey: String(proxy?.unitKey || vassal?.unitKey || ("vassal:" + vassalId)),
      count: 1,
      maxStack: 1,
      status,
      ownerDemonLordId: id(victorId),
      territoryId: id(proxy?.territoryId || proxy?.stationTerritoryId || vassal?.stationTerritoryId || defaultTerritoryId),
      territoryGroupId: id(groupId),
      stackRootId: unitId,
      stackGroupId: unitId,
      xpProgressionType: "alliedStack",
      isVassal: false,
      vassal: false
    };
    for (const key of [
      "vassalId", "vassalLeaderId", "attachedVassalId", "stackUnitId", "stackLeader",
      "leadsStack", "isTerritoryOverseer", "stationTerritoryId", "assignedTerritoryId",
      "intelMissionId", "expeditionId",
      "vassalizedById", "_raidMemberType", "sourceDemonLordId", "surrenderOfferId"
    ]) delete unit[key];
    if (sourceStatus === "dead" || sourceStatus === "captured" || sourceStatus === "released") {
      unit.hp = 0;
    }
    return unit;
  }

  function canAcceptDemonLordSurrender(victor, surrenderingLord, options = {}) {
    if (!victor?.id || !surrenderingLord?.id || id(victor.id) === id(surrenderingLord.id)) return false;
    if (id(victor.status || "active") !== "active" || id(surrenderingLord.status || "active") !== "active") return false;
    const territories = [...new Set(list(surrenderingLord.territoryIds || [surrenderingLord.homeTerritoryId]).map(id).filter(Boolean))];
    if (!territories.length || integer(victor.level, 1) < TERRITORY_GROUP_LEVEL) return false;
    const { race } = surrenderedDemonLordRace(surrenderingLord);
    if (!race || race === "demon_lord" || race === "unassigned") return false;
    const groupId = id(options.groupId || ("surrender-" + id(surrenderingLord.id)));
    const candidate = clone(victor);
    candidate.vassals = list(candidate.vassals);
    const proposed = surrenderedLordVassalRecord(surrenderingLord, victor, groupId, territories[0], options.offerId || "preflight");
    if (candidate.vassals.some(vassal => id(vassal?.id) === id(proposed.id))) return false;
    candidate.vassals.push(proposed);
    return canRetainDividedTerritories(candidate, territories, {
      vassalId: id(proposed.id), groupId, day: options.day
    });
  }

  function resolveDemonLordSurrender(world, options = {}) {
    const surrenderingLord = options.surrenderingLord;
    const victor = options.receivingDemonLord;
    if (!surrenderingLord?.id || !victor?.id) throw new Error("Both Demon Lord records are required for surrender settlement.");
    const offerId = id(options.offerId);
    if (!offerId) throw new Error("A stable surrender offer ID is required.");
    const territories = [...new Set(list(surrenderingLord.territoryIds || [surrenderingLord.homeTerritoryId]).map(id).filter(Boolean))];
    const groupId = id(options.groupId || ("surrender-" + id(surrenderingLord.id)));
    const firstTerritory = territories[0];
    const awardedIds = list(victor.surrenderAPBonusOfferIds).map(id);
    if (awardedIds.includes(offerId)) {
      throw new Error("This surrender offer has already been settled.");
    }
    if (!canAcceptDemonLordSurrender(victor, surrenderingLord, { ...options, groupId })) {
      throw new Error("Surrender acceptance requires level 5, an eligible new overseer, and another living Vassal stationed in the main group.");
    }

    const newVassal = surrenderedLordVassalRecord(surrenderingLord, victor, groupId, firstTerritory, offerId);
    const sourceVassals = list(surrenderingLord.vassals).map(clone);
    const sourceStacks = list(surrenderingLord.armies?.stacks).map(clone);
    const sourceMembers = list(surrenderingLord.members).map(clone);
    const proxyFor = vassal => sourceStacks.find(unit =>
      id(unit?.vassalId) === id(vassal.id) || id(unit?.id) === ("vassal-unit-" + id(vassal.id))
    ) || sourceMembers.find(member =>
      id(member?.vassalId || member?.id) === id(vassal.id) &&
      (member?._raidMemberType === "vassal" || member?.isVassal === true || member?.vassal === true)
    ) || null;

    const inheritedUnitsById = new Map();
    const vassalProxyIds = new Set(sourceVassals.map(vassal => id(proxyFor(vassal)?.id)).filter(Boolean));
    for (const source of [...sourceStacks, ...sourceMembers.filter(member => member?._raidMemberType === "unit")]) {
      if (!source?.id || source._raidMemberType === "demon_lord" || source.isDemonLord === true) continue;
      if (source.vassalId || source.isVassal === true || source.vassal === true || vassalProxyIds.has(id(source.id))) continue;
      const status = id(source.status || "active").toLowerCase();
      if (["dead", "defeated", "captured", "absorbed", "released", "inactive", "destroyed"].includes(status) ||
          Number(source.hp ?? 1) <= 0 || Number(source.count ?? 1) <= 0) continue;
      const unit = {
        ...clone(source),
        ownerDemonLordId: id(victor.id),
        territoryId: territories.includes(id(source.territoryId || source.stationTerritoryId || source.homeTerritoryId))
          ? id(source.territoryId || source.stationTerritoryId || source.homeTerritoryId) : firstTerritory,
        territoryGroupId: groupId,
        status: "active"
      };
      delete unit._raidMemberType;
      inheritedUnitsById.set(id(unit.id), unit);
    }

    for (const vassal of sourceVassals) {
      if (!vassal?.id) continue;
      const proxy = proxyFor(vassal);
      const unit = demotedFormerVassalUnit(vassal, proxy, victor.id, groupId, firstTerritory);
      if (inheritedUnitsById.has(id(unit.id))) continue;
      inheritedUnitsById.set(id(unit.id), unit);
    }
    const formerVassalIds = new Set(sourceVassals.map(vassal => id(vassal?.id)).filter(Boolean));
    for (const unit of inheritedUnitsById.values()) {
      unit.territoryId = territories.includes(id(unit.territoryId)) ? id(unit.territoryId) : firstTerritory;
      unit.territoryGroupId = groupId;
      // Attached stacks become independent regular units when their former
      // Vassal leader is demoted. Never leave links to the old Vassal record.
      if (formerVassalIds.has(id(unit.vassalLeaderId))) delete unit.vassalLeaderId;
      if (formerVassalIds.has(id(unit.attachedVassalId))) delete unit.attachedVassalId;
      if (formerVassalIds.has(id(unit.vassalId))) delete unit.vassalId;
      if (Array.isArray(unit.vassalIds)) unit.vassalIds = unit.vassalIds.filter(value => !formerVassalIds.has(id(value)));
      unit.isVassal = false;
      unit.vassal = false;
    }
    const inheritedUnits = [...inheritedUnitsById.values()];
    const dungeonLayouts = {
      ...object(options.dungeonLayouts),
      ...Object.assign({}, ...list(surrenderingLord.territoryGroups).map(group => object(group?.dungeonLayouts)))
    };

    // All validation has completed before the first ownership mutation.
    victor.vassals = list(victor.vassals);
    victor.vassals.push(newVassal);
    if (Array.isArray(victor.vassalIds) || String(victor.id) === "player") {
      victor.vassalIds = [...new Set([...list(victor.vassalIds).map(id), id(newVassal.id)])];
    }
    const group = retainDividedTerritories(victor, territories, {
      vassalId: newVassal.id, groupId, dungeonLayouts, inheritedUnits, day: options.day
    });

    victor.surrenderAPBonus = Math.max(0, integer(victor.surrenderAPBonus, 0)) + 100;
    victor.surrenderAPBonusOfferIds = [...awardedIds, offerId];
    // Rival records store strategic AP in an object. The player uses a numeric
    // current-AP field, so never replace player.ap with an object.
    if (String(victor.id) !== "player") {
      victor.ap = victor.ap && typeof victor.ap === "object" ? victor.ap : {};
      victor.ap.surrenderBonus = Math.max(0, integer(victor.ap.surrenderBonus, 0)) + 100;
      victor.ap.surrenderBonusOfferIds = [...list(victor.ap.surrenderBonusOfferIds).map(id), offerId];
    } else {
      victor.apMax = Math.max(1, integer(victor.apMax, 100) + 100);
    }

    const ownerId = id(options.victorCountryId || victor.countryId || victor.id);
    const ownership = world?.countries?.territoryCountry;
    world.owners = object(world.owners);
    world.territoryDemonLordOwners = object(world.territoryDemonLordOwners);
    for (const territoryId of territories) {
      if (ownership) setTerritoryCountryOwner(world, territoryId, ownerId, "chaos", options.registry);
      world.owners[territoryId] = "chaos";
      world.territoryDemonLordOwners[territoryId] = id(victor.id);
    }

    victor.members = list(victor.members);
    const existingMemberIds = new Set(victor.members.map(member => id(member?.id)));
    if (!existingMemberIds.has(id(newVassal.id))) {
      victor.members.push({ ...clone(newVassal), id: id(newVassal.id), _raidMemberType: "vassal", isVassal: true });
    }
    for (const unit of inheritedUnits) {
      if (!existingMemberIds.has(id(unit.id))) victor.members.push({ ...clone(unit), _raidMemberType: "unit", isVassal: false, vassal: false });
    }

    for (const site of list(options.dungeonSites)) {
      if (!territories.includes(id(site?.tileId)) || id(site?.ownerDemonLordId) !== id(surrenderingLord.id)) continue;
      site.ownerDemonLordId = id(victor.id);
      site.ownerFaction = "chaos";
      site.territoryGroupId = groupId;
      site.groupOverseerVassalId = id(newVassal.id);
    }

    surrenderingLord.status = "vassalized";
    surrenderingLord.vassalizedById = id(victor.id);
    surrenderingLord.surrenderOfferId = offerId;
    surrenderingLord.territoryIds = [];
    surrenderingLord.territoryCount = 0;
    surrenderingLord.tileId = "";
    surrenderingLord.homeTerritoryId = "";
    surrenderingLord.currentExpeditionId = null;
    surrenderingLord.vassalIds = [];
    surrenderingLord.members = [];
    surrenderingLord.vassals = [];
    surrenderingLord.units = [];
    surrenderingLord.territoryGroups = [];
    surrenderingLord.territoryGroupsUnlocked = false;
    surrenderingLord.armies = surrenderingLord.armies && typeof surrenderingLord.armies === "object" ? surrenderingLord.armies : {};
    surrenderingLord.armies.stacks = [];
    surrenderingLord.prisoners = [];
    surrenderingLord.prisonerHistory = [];
    return {
      surrenderedLordId: id(surrenderingLord.id),
      victorId: id(victor.id),
      vassal: clone(newVassal),
      transferredTerritories: territories,
      inheritedUnits: clone(inheritedUnits),
      group: clone(group),
      maximumAPBonus: 100
    };
  }

  function resolveDemonLordDefeat(world, options = {}) {
    const lord = options.defeatedLord;
    if (!lord?.id) throw new Error('The defeated Demon Lord record is required.');
    const victor = options.victoriousDemonLord || null;
    const humanCountryId = options.liberatingCountryId ? id(options.liberatingCountryId) : null;
    const allTerritories = list(lord.territoryIds || [lord.homeTerritoryId]).map(id).filter(Boolean);
    const allCoresDestroyed = options.reason === 'all_cores_destroyed' || options.reason === 'all_territories_lost';
    const directlyKilledByDemonLord = options.reason === 'direct_kill' &&
      options.killerType === 'demon_lord_or_vassal' && !!victor?.id;
    const humanVictory = options.killerType === 'human_party' || options.reason === 'human_last_core';
    const transferToVictor = !!victor?.id && !humanVictory && (directlyKilledByDemonLord || allCoresDestroyed);
    // Defeated forces survive only when the user/AI explicitly selects a valid
    // divided holding after a direct Demon Lord/Vassal kill. Every other route
    // (including omitted/invalid choices and any core/territory elimination)
    // absorbs the land and destroys its remaining garrison.
    const requestedDivision = directlyKilledByDemonLord && options.absorb !== true &&
      options.territoryChoice === 'divided';
    const canDivide = requestedDivision && canRetainDividedTerritories(victor, allTerritories, options);
    const deletedUnits = [];
    let inheritedUnits = [];
    const survivingForcesAt = territoryId => list(options.unitsByTerritory?.[id(territoryId)]).filter(unit => {
      const unitId = id(unit?.id || unit);
      if (unitId && unitId === id(lord.id)) return false;
      if (!unit || typeof unit !== 'object') return true;
      if (unit.isDemonLord === true || id(unit._raidMemberType) === 'demon_lord') return false;
      const status = id(unit.status || 'active').toLowerCase();
      if (['dead', 'defeated', 'captured', 'imprisoned', 'released', 'retired', 'inactive', 'destroyed'].includes(status)) return false;
      if (unit.hp != null && Number(unit.hp) <= 0) return false;
      if (unit.count != null && Number(unit.count) <= 0) return false;
      return true;
    });
    if (transferToVictor) {
      const conquered = list(options.remainingTerritories || allTerritories);
      for (const territoryId of conquered) {
        const currentUnits = survivingForcesAt(territoryId);
        if (canDivide) inheritedUnits.push(...clone(currentUnits));
        else deletedUnits.push(...clone(currentUnits));
      }
      if (world?.countries?.territoryCountry) {
        const ownerId = id(options.victorCountryId || victor.countryId || victor.id);
        for (const territoryId of allTerritories) setTerritoryCountryOwner(world, territoryId, ownerId, 'chaos', options.registry);
      }
      world.owners = object(world.owners);
      world.territoryDemonLordOwners = object(world.territoryDemonLordOwners);
      for (const territoryId of allTerritories) {
        world.owners[territoryId] = 'chaos';
        world.territoryDemonLordOwners[territoryId] = id(victor.id);
      }
      if (canDivide) {
        const group = retainDividedTerritories(victor, allTerritories, { ...options, inheritedUnits });
        for (const unit of inheritedUnits) unit.territoryGroupId = group.id;
      } else {
        // Missing or invalid divided instructions safely resolve as absorption.
        // Core/territory elimination is never a divided-inheritance event.
        absorbTerritories(victor, allTerritories, options);
      }
    } else if (humanVictory) {
      for (const territoryId of allTerritories) deletedUnits.push(...clone(survivingForcesAt(territoryId)));
      const ownership = world?.countries?.territoryCountry;
      if (ownership && humanCountryId) {
        for (const territoryId of allTerritories) {
          setTerritoryCountryOwner(world, territoryId, humanCountryId, 'neutral', options.registry);
        }
      }
      if (world) {
        world.territoryDemonLordOwners = object(world.territoryDemonLordOwners);
        for (const territoryId of allTerritories) delete world.territoryDemonLordOwners[territoryId];
      }
    } else {
      for (const territoryId of allTerritories) deletedUnits.push(...clone(survivingForcesAt(territoryId)));
    }
    lord.status = 'dead';
    lord.defeatReason = options.reason || 'eliminated';
    lord.territoryIds = [];
    lord.territoryCount = 0;
    lord.armies = lord.armies || { stacks: [] };
    lord.armies.stacks = [];
    return { defeatedLordId: id(lord.id), victorId: victor?.id || null, transferredTerritories: transferToVictor ? allTerritories : [],
      inheritedUnits, deletedUnits, humanCountryId, reason: lord.defeatReason };
  }

  function ensureTerritoryGroups(lord) {
    if (!lord || typeof lord !== 'object') throw new Error('A Demon Lord record is required.');
    const territories = [...new Set(list(lord.territoryIds || [lord.homeTerritoryId]).map(id).filter(Boolean))];
    if (!Array.isArray(lord.territoryGroups) || !lord.territoryGroups.length) {
      lord.territoryGroups = [{ id: 'main', territoryIds: territories, vassalIds: [], unsupervisedSinceDay: null }];
    }
    lord.territoryGroups = lord.territoryGroups.map((group, index) => ({
      ...clone(object(group)),
      id: id(group.id || (index === 0 ? 'main' : 'group-' + (index + 1))),
      territoryIds: [...new Set(list(group.territoryIds).map(id).filter(t => territories.includes(t)))],
      vassalIds: list(group.vassalIds).map(id),
      unsupervisedSinceDay: group.unsupervisedSinceDay == null ? null : integer(group.unsupervisedSinceDay, null),
      dungeonLayouts: object(group.dungeonLayouts)
    })).filter(group => group.territoryIds.length > 0);
    if (!lord.territoryGroups.some(group => group.id === 'main')) {
      lord.territoryGroups.unshift({ id: 'main', territoryIds: [], vassalIds: [], unsupervisedSinceDay: null });
    }
    const claimed = new Set();
    for (const group of lord.territoryGroups) {
      group.territoryIds = group.territoryIds.filter(territoryId => {
        if (claimed.has(territoryId)) return false;
        claimed.add(territoryId);
        return true;
      });
    }
    for (const territoryId of territories) if (!claimed.has(territoryId)) {
      lord.territoryGroups[0].territoryIds.push(territoryId);
      claimed.add(territoryId);
    }
    lord.territoryGroups = lord.territoryGroups.filter((group,index) => index === 0 || group.territoryIds.length > 0);
    lord.territoryGroups[0].territoryIds = [...new Set(lord.territoryGroups[0].territoryIds)];
    return lord.territoryGroups;
  }

  function groupForTerritory(lord, territoryId) {
    return ensureTerritoryGroups(lord).find(group => group.territoryIds.includes(id(territoryId))) || null;
  }

  function validateVassalInGroup(lord, group, currentDay) {
    const vassals = list(lord.vassals);
    return vassals.some(vassal => {
      const station = id(vassal?.stationTerritoryId || vassal?.territoryId || vassal?.assignedTerritoryId);
      const status = id(vassal?.status || 'loyal').toLowerCase();
      return station && group.territoryIds.includes(station) &&
        !['dead', 'defeated', 'captured', 'imprisoned', 'released', 'retired', 'inactive'].includes(status) &&
        Number(vassal.hp ?? vassal.maxHp ?? 1) > 0 &&
        !vassal.expeditionId && !vassal.intelMissionId;
    });
  }

  function createTerritoryGroup(lord, territoryIds, options = {}) {
    if (integer(lord?.level, 1) < TERRITORY_GROUP_LEVEL) throw new Error('Territory groups unlock at Demon Lord level 5.');
    const groups = ensureTerritoryGroups(lord);
    const selected = [...new Set(list(territoryIds).map(id).filter(Boolean))];
    if (!selected.length) throw new Error('A territory group must contain at least one territory.');
    if (selected.some(territoryId => !list(lord.territoryIds).map(id).includes(territoryId))) throw new Error('Every grouped territory must belong to this Demon Lord.');
    const main = groups.find(group => group.id === 'main');
    if (!validateVassalInGroup(lord, main, options.day)) throw new Error('A living Vassal must remain stationed in the main territory group before creating a split group.');
    const newId = id(options.id || 'group-' + (groups.length + 1));
    if (groups.some(group => group.id === newId)) throw new Error('Territory group IDs must be unique.');
    if (main.territoryIds.length - selected.length < 1) throw new Error('The main group must retain at least one territory.');
    const overseer = list(lord.vassals).find(vassal => id(vassal?.id) === id(options.vassalId));
    if (!overseer || ['dead', 'defeated', 'captured', 'imprisoned', 'released', 'retired', 'inactive'].includes(id(overseer.status || 'loyal').toLowerCase()) ||
        Number(overseer.hp ?? overseer.maxHp ?? 1) <= 0 || overseer.expeditionId || overseer.intelMissionId) {
      throw new Error('A living, available Vassal must be assigned to oversee the new territory group.');
    }
    for (const territoryId of selected) main.territoryIds = main.territoryIds.filter(item => item !== territoryId);
    const created = { id: newId, territoryIds: selected, vassalIds: [], unsupervisedSinceDay: null,
      overseerVassalId: id(options.vassalId), dungeonLayouts: {} };
    groups.push(created);
    stationVassal(lord, options.vassalId, selected[0]);
    return clone(created);
  }

  function stationVassal(lord, vassalId, territoryId) {
    const vassal = list(lord?.vassals).find(item => id(item.id) === id(vassalId));
    if (!vassal) throw new Error('The Vassal could not be found.');
    const group = groupForTerritory(lord, territoryId);
    if (!group) throw new Error('The destination territory does not belong to a group.');
    if (['dead', 'defeated', 'captured', 'imprisoned', 'released', 'retired', 'inactive'].includes(id(vassal.status || 'loyal').toLowerCase()) ||
        Number(vassal.hp ?? vassal.maxHp ?? 1) <= 0 || vassal.expeditionId || vassal.intelMissionId) {
      throw new Error('Only a living, present Vassal can oversee a territory group.');
    }
    vassal.stationTerritoryId = id(territoryId);
    vassal.assignedTerritoryId = id(territoryId);
    vassal.territoryGroupId = group.id;
    vassal.isTerritoryOverseer = true;
    group.overseerVassalId = id(vassalId);
    group.unsupervisedSinceDay = null;
    group.vassalIds = list(group.vassalIds).filter(value => value !== id(vassalId));
    group.vassalIds.push(id(vassalId));
    for (const other of lord.territoryGroups) if (other.id !== group.id) {
      other.vassalIds = list(other.vassalIds).filter(value => value !== id(vassalId));
      if (id(other.overseerVassalId) === id(vassalId)) other.overseerVassalId = null;
    }
    return clone(group);
  }

  function territoryGroupAPMultiplier(lord) {
    const groups = ensureTerritoryGroups(lord);
    const separated = Math.max(0, groups.length - 1);
    return Math.pow(0.5, separated);
  }

  function effectiveMaximumAP(lord, nominalMaximumAP) {
    return Math.floor(Math.max(0, Number(nominalMaximumAP) || 0) * territoryGroupAPMultiplier(lord));
  }

  function processTerritoryGroups(lord, day, options = {}) {
    const currentDay = Math.max(1, integer(day, 1));
    const groups = ensureTerritoryGroups(lord);
    const collapsed = [];
    const main = groups.find(group => group.id === 'main');
    if (groups.length > 1) {
      if (validateVassalInGroup(lord, main, currentDay)) main.unsupervisedSinceDay = null;
      else if (main.unsupervisedSinceDay == null) main.unsupervisedSinceDay = currentDay;
      if (main.unsupervisedSinceDay != null && currentDay - main.unsupervisedSinceDay >= GROUP_VASSAL_GRACE_DAYS) {
        for (const group of groups.filter(item => item.id !== 'main')) {
          main.territoryIds.push(...group.territoryIds);
          const groupTerritories = new Set(group.territoryIds);
          const lostTroops = list(lord.armies?.stacks).filter(unit =>
            groupTerritories.has(id(unit.territoryId || unit.stationTerritoryId || unit.homeTerritoryId)) ||
            id(unit.territoryGroupId) === group.id);
          lord.armies = lord.armies || { stacks: [] };
          lord.armies.stacks = list(lord.armies.stacks).filter(unit => !lostTroops.includes(unit));
          list(lord.units).filter(unit => groupTerritories.has(id(unit.territoryId || unit.homeTerritoryId)) || id(unit.territoryGroupId) === group.id)
            .forEach(unit => { unit.status = 'dead'; unit.hp = 0; });
          collapsed.push({ groupId: group.id, territoryIds: [...group.territoryIds], troopsLost: lostTroops.length, reason: 'main_group_unstaffed' });
        }
        lord.territoryGroups = [main];
        main.unsupervisedSinceDay = currentDay;
      }
    }
    for (const group of [...lord.territoryGroups]) {
      if (group.id === 'main') continue;
      if (validateVassalInGroup(lord, group, currentDay)) {
        group.unsupervisedSinceDay = null;
        continue;
      }
      if (group.unsupervisedSinceDay == null) group.unsupervisedSinceDay = currentDay;
      if (currentDay - group.unsupervisedSinceDay < GROUP_VASSAL_GRACE_DAYS) continue;
      main.territoryIds.push(...group.territoryIds);
      const groupTerritories = new Set(group.territoryIds);
      const lostTroops = list(lord.armies?.stacks).filter(unit =>
        groupTerritories.has(id(unit.territoryId || unit.stationTerritoryId || unit.homeTerritoryId)) ||
        id(unit.territoryGroupId) === group.id);
      lord.armies = lord.armies || { stacks: [] };
      lord.armies.stacks = list(lord.armies.stacks).filter(unit => !lostTroops.includes(unit));
      list(lord.units).filter(unit => groupTerritories.has(id(unit.territoryId || unit.homeTerritoryId)) || id(unit.territoryGroupId) === group.id)
        .forEach(unit => { unit.status = 'dead'; unit.hp = 0; });
      collapsed.push({ groupId: group.id, territoryIds: [...group.territoryIds], troopsLost: lostTroops.length, reason: 'group_unstaffed' });
      lord.territoryGroups = lord.territoryGroups.filter(item => item.id !== group.id);
    }
    if (collapsed.length) {
      lord.territoryGroups = ensureTerritoryGroups(lord);
      lord.territoryCount = list(lord.territoryIds).length;
    }
    return { collapsed, apMultiplier: territoryGroupAPMultiplier(lord) };
  }

  function absorbTerritories(victor, territoryIds, options = {}) {
    const selected = [...new Set(list(territoryIds).map(id).filter(Boolean))];
    if (!selected.length) throw new Error('Select at least one territory to absorb.');
    const groups = ensureTerritoryGroups(victor);
    const main = groups.find(group => group.id === 'main');
    const absorbedUnits = list(options.unitsByTerritory ? selected.flatMap(tile => list(options.unitsByTerritory[tile])) : []);
    main.territoryIds = [...new Set([...main.territoryIds, ...selected])];
    victor.territoryIds = [...new Set([...list(victor.territoryIds), ...selected])];
    victor.territoryCount = victor.territoryIds.length;
    if (absorbedUnits.length) {
      const ids = new Set(absorbedUnits.map(unit => id(unit.id)));
      victor.armies = victor.armies || { stacks: [] };
      victor.armies.stacks = list(victor.armies.stacks).filter(unit => !ids.has(id(unit.id)));
    }
    const protection = options.world ? ensure(options.world, options.turn).territoryProtection : null;
    if (protection) for (const territoryId of selected) protection[territoryId] = Math.max(integer(protection[territoryId]), integer(options.day, 1) + 1);
    if (options.resetDungeon) options.resetDungeon(selected, victor);
    return { absorbedTerritories: selected, deletedUnits: absorbedUnits.length, protectedUntilDay: integer(options.day, 1) + 1 };
  }

  function canRetainDividedTerritories(victor, territoryIds, options = {}) {
    if (!victor || integer(victor.level, 1) < TERRITORY_GROUP_LEVEL || !options.vassalId) return false;
    const selected = [...new Set(list(territoryIds).map(id).filter(Boolean))];
    if (!selected.length) return false;
    // Normalize a candidate copy only. This predicate must not mutate the
    // authoritative Lord even when older saves are missing optional group fields.
    const candidate = clone(victor);
    const groups = ensureTerritoryGroups(candidate);
    const main = groups.find(group => group.id === 'main');
    const currentTerritories = new Set(list(candidate.territoryIds).map(id));
    if (!main || !main.territoryIds.length ||
      selected.some(territoryId => currentTerritories.has(territoryId)) ||
      groups.some(group => id(group.id) === id(options.groupId || 'conquered-' + (groups.length + 1)))) return false;
    const mainVassals = list(candidate.vassals).filter(vassal => {
      const station = id(vassal?.stationTerritoryId || vassal?.territoryId || vassal?.assignedTerritoryId);
      return station && main.territoryIds.includes(station) &&
        !['dead', 'defeated', 'captured', 'imprisoned', 'released', 'retired', 'inactive'].includes(id(vassal?.status || 'loyal').toLowerCase()) &&
        Number(vassal?.hp ?? vassal?.maxHp ?? 1) > 0 && !vassal?.expeditionId && !vassal?.intelMissionId;
    });
    if (!mainVassals.length) return false;
    const overseer = list(candidate.vassals).find(vassal => id(vassal?.id) === id(options.vassalId));
    const overseerAlive = !!overseer &&
      !['dead', 'defeated', 'captured', 'imprisoned', 'released', 'retired', 'inactive'].includes(id(overseer.status || 'loyal').toLowerCase()) &&
      Number(overseer.hp ?? overseer.maxHp ?? 1) > 0 && !overseer.expeditionId && !overseer.intelMissionId;
    const station = id(overseer?.stationTerritoryId || overseer?.territoryId || overseer?.assignedTerritoryId);
    const alreadyOverseesSatellite = groups.some(group => group.id !== 'main' && (
      id(group.overseerVassalId) === id(options.vassalId) ||
      list(group.vassalIds).includes(id(options.vassalId)) ||
      id(overseer?.territoryGroupId) === id(group.id) ||
      (station && group.territoryIds.includes(station))
    ));
    // One Vassal may oversee only one satellite group. Moving a main-group
    // Vassal is valid only when another living Vassal remains in the main group.
    return overseerAlive && !alreadyOverseesSatellite &&
      mainVassals.some(vassal => id(vassal.id) !== id(options.vassalId));
  }

  function retainDividedTerritories(victor, territoryIds, options = {}) {
    const selected = [...new Set(list(territoryIds).map(id).filter(Boolean))];
    if (!selected.length) throw new Error('Select at least one territory to retain.');
    if (!canRetainDividedTerritories(victor, selected, options)) {
      throw new Error('Divided territory retention requires level 5, a staffed main group, a free group ID, and a living available Vassal.');
    }
    const groups = ensureTerritoryGroups(victor);
    const main = groups.find(group => group.id === 'main');
    const groupId = id(options.groupId || 'conquered-' + (groups.length + 1));
    // All checks have completed before the first mutation.
    victor.territoryIds = [...new Set([...list(victor.territoryIds), ...selected])];
    victor.territoryCount = victor.territoryIds.length;
    const expandedGroups = ensureTerritoryGroups(victor);
    const expandedMain = expandedGroups.find(group => group.id === 'main');
    expandedMain.territoryIds = expandedMain.territoryIds.filter(territoryId => !selected.includes(territoryId));
    const group = { id: groupId, territoryIds: selected, vassalIds: [], unsupervisedSinceDay: null,
      overseerVassalId: id(options.vassalId), dungeonLayouts: object(options.dungeonLayouts) };
    expandedGroups.push(group);
    stationVassal(victor, options.vassalId, selected[0]);
    if (options.inheritedUnits?.length) {
      const inherited = clone(options.inheritedUnits).map(unit => ({ ...unit, territoryGroupId: groupId }));
      const inheritedVassals = inherited.filter(unit => unit &&
        (unit._raidMemberType === 'vassal' || unit.isVassal === true || unit.vassal === true));
      const inheritedTroops = inherited.filter(unit => !inheritedVassals.includes(unit));
      const liveGroup = ensureTerritoryGroups(victor).find(item => item.id === groupId);
      if (!liveGroup) throw new Error('The retained territory group was lost during Vassal stationing.');
      victor.vassals = list(victor.vassals);
      const knownVassals = new Map(victor.vassals.map(vassal => [id(vassal.id), vassal]));
      for (const vassal of inheritedVassals) {
        const existing = knownVassals.get(id(vassal.id));
        const stationedTerritory = id(vassal.stationTerritoryId || vassal.territoryId ||
          vassal.assignedTerritoryId || selected[0]);
        const updated = { ...(existing || {}), ...vassal,
          territoryGroupId: groupId,
          stationTerritoryId: stationedTerritory,
          assignedTerritoryId: stationedTerritory,
          isTerritoryOverseer: id(vassal.id) === id(options.vassalId)
        };
        if (existing) Object.assign(existing, updated);
        else { victor.vassals.push(updated); knownVassals.set(id(updated.id), updated); }
        if (!liveGroup.vassalIds.includes(id(vassal.id))) liveGroup.vassalIds.push(id(vassal.id));
      }
      if (inheritedTroops.length) {
        victor.armies = victor.armies || { stacks: [] };
        const existingIds = new Set(list(victor.armies.stacks).map(unit => id(unit.id)));
        victor.armies.stacks = [...list(victor.armies.stacks),
          ...inheritedTroops.filter(unit => !existingIds.has(id(unit.id)))];
      }
      for (const unit of options.inheritedUnits) unit.territoryGroupId = groupId;
    }
    return clone(ensureTerritoryGroups(victor).find(item => item.id === groupId) || group);
  }

  function territoryGroupOverseer(lord, group) {
    const candidates = list(lord?.vassals);
    const requested = id(group?.overseerVassalId);
    const valid = vassal => {
      const status = id(vassal?.status || 'loyal').toLowerCase();
      return !!vassal && !['dead', 'defeated', 'captured', 'imprisoned', 'released', 'retired', 'inactive'].includes(status) &&
        Number(vassal.hp ?? vassal.maxHp ?? 1) > 0 && !vassal.expeditionId && !vassal.intelMissionId;
    };
    if (requested) {
      const exact = candidates.find(vassal => id(vassal.id) === requested);
      const exactStation = id(exact?.stationTerritoryId || exact?.territoryId || exact?.assignedTerritoryId);
      if (valid(exact) && (id(exact.territoryGroupId) === id(group.id) ||
          list(group?.vassalIds).includes(requested) ||
          list(group?.territoryIds).map(id).includes(exactStation))) return exact;
    }
    const territories = new Set(list(group?.territoryIds).map(id));
    return candidates.find(vassal => valid(vassal) &&
      (id(vassal.territoryGroupId) === id(group.id) ||
       territories.has(id(vassal.stationTerritoryId || vassal.territoryId || vassal.assignedTerritoryId)) ||
       list(group?.vassalIds).includes(id(vassal.id)))) || null;
  }

  function commandTerritoryGroups(lord, day, options = {}) {
    if (!lord || typeof lord !== 'object') throw new Error('A Demon Lord record is required.');
    const currentDay = Math.max(1, integer(day, 1));
    const groups = ensureTerritoryGroups(lord);
    const units = [...list(lord.armies?.stacks), ...list(lord.units)];
    const seen = new Set();
    const uniqueUnits = units.filter(unit => {
      const key = id(unit?.id);
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    const commands = [];
    for (const group of groups) {
      if (group.id === 'main') continue;
      const overseer = territoryGroupOverseer(lord, group);
      if (!overseer) {
        commands.push({ groupId: group.id, status: 'uncommanded', unitIds: [] });
        continue;
      }
      const traits = object(overseer.nationalLeadership?.traits || overseer.personality?.traits || overseer.personality);
      const aggression = clamp(traits.aggression ?? 50, 0, 100);
      const caution = clamp(traits.caution ?? 50, 0, 100);
      const independence = clamp(traits.independence ?? 50, 0, 100);
      const posture = aggression >= 70 && caution < 55 ? 'forward_defense' :
        caution >= 70 ? 'fortified_defense' : independence >= 70 ? 'active_patrol' : 'balanced_defense';
      const territorySet = new Set(group.territoryIds);
      const commanded = [];
      for (const unit of uniqueUnits) {
        const status = id(unit?.status || 'active').toLowerCase();
        if (!unit || ['dead', 'defeated', 'captured', 'retired', 'inactive', 'destroyed'].includes(status) ||
            Number(unit.hp ?? 1) <= 0 || Number(unit.count ?? 1) <= 0) continue;
        const station = id(unit.territoryId || unit.stationTerritoryId || unit.homeTerritoryId);
        const belongs = id(unit.territoryGroupId) === group.id ||
          (station && territorySet.has(station)) ||
          id(unit.vassalId || unit.attachedVassalId) === id(overseer.id);
        if (!belongs) continue;
        unit.territoryGroupId = group.id;
        unit.assignedGroupCommanderId = id(overseer.id);
        unit.groupCommandPosture = posture;
        commanded.push(id(unit.id));
      }
      // This is organizational state only: no AP is created, refunded, or spent here.
      group.commandPlan = {
        overseerVassalId: id(overseer.id),
        posture,
        unitIds: commanded,
        territoryIds: [...group.territoryIds],
        lastCommandDay: currentDay
      };
      group.lastCommandDay = currentDay;
      overseer.commandedTerritoryGroupId = group.id;
      commands.push({ groupId: group.id, overseerVassalId: id(overseer.id), posture, unitIds: commanded });
    }
    return { commands, commandedGroups: commands.filter(item => item.status !== 'uncommanded').length,
      uncommandedGroups: commands.filter(item => item.status === 'uncommanded').length };
  }

  function groupTroopValue(units) {
    const rankScore = { F: 1, E: 2, D: 3, C: 4, B: 5, A: 6, S: 7, SS: 8 };
    return list(units).reduce((sum, unit) => {
      const status = id(unit?.status || 'active').toLowerCase();
      if (!unit || ['dead', 'defeated', 'captured', 'retired', 'inactive', 'destroyed'].includes(status) ||
          Number(unit.hp ?? 1) <= 0 || Number(unit.count ?? 1) <= 0) return sum;
      const rank = rankScore[id(unit.overallRank || unit.rank || 'F').toUpperCase()] || 1;
      const count = Math.max(1, Number(unit.count) || 1);
      const level = Math.max(1, Number(unit.level) || 1);
      return sum + Math.min(10, rank * Math.sqrt(count) + Math.min(3, (level - 1) * 0.08));
    }, 0);
  }

  function availableOverseersForDivision(lord, territoryIds, options = {}) {
    return list(options.vassals || lord?.vassals).filter(vassal => {
      const status = id(vassal?.status || 'loyal').toLowerCase();
      if (!vassal || ['dead', 'defeated', 'captured', 'imprisoned', 'released', 'retired', 'inactive'].includes(status) ||
          Number(vassal.hp ?? vassal.maxHp ?? 1) <= 0 || vassal.expeditionId || vassal.intelMissionId) return false;
      return canRetainDividedTerritories(lord, territoryIds, { vassalId: id(vassal.id), day: options.day });
    }).sort((a, b) => {
      const score = vassal => {
        const rank = { F: 1, E: 2, D: 3, C: 4, B: 5, A: 6, S: 7, SS: 8 }[id(vassal.overallRank || vassal.rank || 'F').toUpperCase()] || 1;
        const level = Math.max(1, Number(vassal.level) || 1);
        const loyalty = Number(vassal.loyalty ?? vassal.bond ?? 50);
        return rank * 3 + Math.min(20, level * 0.25) + loyalty * 0.05;
      };
      return score(b) - score(a) || id(a.id).localeCompare(id(b.id));
    });
  }

  function evaluateTerritoryDivision(victor, territoryIds, options = {}) {
    const selected = [...new Set(list(territoryIds).map(id).filter(Boolean))];
    const candidates = availableOverseersForDivision(victor, selected, options);
    if (!candidates.length) return { shouldDivide: false, score: 0, threshold: 50, overseer: null, reasons: ['No eligible overseer can staff both the main and new groups.'] };
    const units = options.survivingUnits || selected.flatMap(tile => list(options.unitsByTerritory?.[tile]));
    const forceValue = groupTroopValue(units);
    const groupCount = Math.max(1, ensureTerritoryGroups(victor).length);
    const traits = object(victor?.nationalLeadership?.traits || victor?.personality?.traits || victor?.personality);
    const overseer = candidates[0];
    const overseerTraits = object(overseer?.nationalLeadership?.traits || overseer?.personality?.traits || overseer?.personality);
    const autonomy = Number(overseerTraits.independence ?? traits.independence ?? 50);
    const pragmatism = Number(overseerTraits.pragmatism ?? traits.pragmatism ?? 50);
    const ambition = Number(traits.ambition ?? 50);
    const caution = Number(traits.caution ?? 50);
    const forceBenefit = Math.min(25, forceValue * 1.15);
    const territoryBenefit = Math.min(8, selected.length * 2);
    const overseerBenefit = Math.min(8, (Number(overseer.level) || 1) * 0.25 +
      (({ F: 1, E: 2, D: 3, C: 4, B: 5, A: 6, S: 7, SS: 8 })[id(overseer.overallRank || overseer.rank || 'F').toUpperCase()] || 1));
    const personality = (autonomy - 50) * 0.18 + (pragmatism - 50) * 0.12 -
      (ambition - 50) * 0.07 - (caution - 50) * 0.05;
    // A further group halves the remaining parent AP pool again; the marginal cost
    // therefore grows as the Lord accumulates already-separated groups.
    const apOpportunityCost = 18 + Math.max(0, groupCount - 1) * 7;
    const score = clamp(60 + forceBenefit + territoryBenefit + overseerBenefit + personality - apOpportunityCost, 0, 100);
    return { shouldDivide: score >= 50, score: Math.round(score * 100) / 100, threshold: 50,
      overseer: clone(overseer), overseerId: id(overseer.id), forceValue: Math.round(forceValue * 100) / 100,
      groupCount, apOpportunityCost, reasons: [
        'Inherited surviving troops: +' + Math.round(forceBenefit * 100) / 100,
        'Territory value: +' + territoryBenefit,
        'Overseer suitability: +' + Math.round(overseerBenefit * 100) / 100,
        'Personality: ' + (personality >= 0 ? '+' : '') + Math.round(personality * 100) / 100,
        'Marginal AP opportunity cost: -' + apOpportunityCost
      ] };
  }

  function evaluateTerritoryGroupRetention(lord, groupId, options = {}) {
    const groups = ensureTerritoryGroups(lord);
    const group = groups.find(item => item.id === id(groupId) && item.id !== 'main');
    if (!group) return { keep: false, score: 0, reason: 'missing_group' };
    const overseer = territoryGroupOverseer(lord, group);
    if (!overseer) return { keep: false, score: 0, reason: 'no_overseer' };
    const territories = new Set(group.territoryIds);
    const units = [
      ...list(lord?.armies?.stacks),
      ...list(lord?.units)
    ].filter(unit => id(unit.territoryGroupId) === group.id ||
      territories.has(id(unit.territoryId || unit.stationTerritoryId || unit.homeTerritoryId)));
    const forceBenefit = Math.min(25, groupTroopValue(units) * 0.9);
    const layouts = Object.values(object(group.dungeonLayouts));
    const layoutRooms = layouts.reduce((sum, layout) => sum + list(layout?.rooms).length, 0);
    const trapCount = layouts.reduce((sum, layout) => sum + list(layout?.rooms).filter(room =>
      room && (id(room.template).startsWith('trap_') || room.kind === 'trap')).length, 0);
    const dungeonBenefit = Math.min(12, layouts.length * 2 + trapCount * 1.5 + layoutRooms * 0.15);
    const overseerTraits = object(overseer.nationalLeadership?.traits || overseer.personality?.traits || overseer.personality);
    const rulerTraits = object(lord?.nationalLeadership?.traits || lord?.personality?.traits || lord?.personality);
    const autonomy = Number(overseerTraits.independence ?? 50);
    const pragmatic = Number(overseerTraits.pragmatism ?? rulerTraits.pragmatism ?? 50);
    const caution = Number(rulerTraits.caution ?? 50);
    const centralization = Number(rulerTraits.ambition ?? 50);
    const personality = (autonomy - 50) * 0.22 + (pragmatic - 50) * 0.1 -
      (caution - 50) * 0.06 - (centralization - 50) * 0.08;
    const groupCount = Math.max(1, groups.length);
    const apOpportunityCost = 18 + Math.max(0, groupCount - 2) * 7;
    const territoryBenefit = Math.min(8, group.territoryIds.length * 2);
    const score = clamp(40 + forceBenefit + dungeonBenefit + territoryBenefit + personality - apOpportunityCost, 0, 100);
    return { keep: score >= 50, score: Math.round(score * 100) / 100, groupId: group.id,
      overseerId: id(overseer.id), forceBenefit, dungeonBenefit, territoryBenefit, personality,
      apOpportunityCost, reason: score >= 50 ? 'delegated_value_exceeds_ap_cost' : 'ap_cost_exceeds_delegated_value' };
  }

  function consolidateTerritoryGroup(lord, groupId) {
    if (!lord || !lord.id) throw new Error('A Demon Lord record is required.');
    const groups = ensureTerritoryGroups(lord);
    const group = groups.find(item => item.id === id(groupId) && item.id !== 'main');
    if (!group) throw new Error('A non-main territory group is required for consolidation.');
    const main = groups.find(item => item.id === 'main');
    if (!main) throw new Error('The main territory group is missing.');
    const selected = new Set(group.territoryIds);
    const mergedLayouts = { ...object(main.dungeonLayouts) };
    for (const [territoryId, layout] of Object.entries(object(group.dungeonLayouts))) {
      if (!mergedLayouts[territoryId]) mergedLayouts[territoryId] = clone(layout);
    }
    main.dungeonLayouts = mergedLayouts;
    main.territoryIds = [...new Set([...main.territoryIds, ...group.territoryIds])];
    const movedUnits = new Set();
    const moveUnit = unit => {
      if (!unit || typeof unit !== 'object') return;
      if (id(unit.territoryGroupId) === group.id ||
          selected.has(id(unit.territoryId || unit.stationTerritoryId || unit.homeTerritoryId))) {
        unit.territoryGroupId = 'main';
        // The former overseer no longer owns this troop's command assignment.
        delete unit.assignedGroupCommanderId;
        delete unit.groupCommandPosture;
        movedUnits.add(id(unit.id));
      }
    };
    for (const unit of list(lord.armies?.stacks)) moveUnit(unit);
    for (const unit of list(lord.units)) moveUnit(unit);
    const mainAnchor = main.territoryIds[0] || id(lord.homeTerritoryId);
    const movedVassals = new Set();
    for (const vassal of list(lord.vassals)) {
      if (id(vassal.territoryGroupId) === group.id ||
          id(vassal.stationTerritoryId || vassal.territoryId || vassal.assignedTerritoryId) &&
            selected.has(id(vassal.stationTerritoryId || vassal.territoryId || vassal.assignedTerritoryId)) ||
          list(group.vassalIds).includes(id(vassal.id))) {
        vassal.territoryGroupId = 'main';
        vassal.isTerritoryOverseer = false;
        if (!id(vassal.stationTerritoryId || vassal.territoryId || vassal.assignedTerritoryId)) {
          vassal.stationTerritoryId = mainAnchor;
          vassal.assignedTerritoryId = mainAnchor;
        }
        if (!main.vassalIds.includes(id(vassal.id))) main.vassalIds.push(id(vassal.id));
        movedVassals.add(id(vassal.id));
      }
    }
    lord.territoryGroups = groups.filter(item => item.id !== group.id);
    lord.territoryIds = [...new Set([...list(lord.territoryIds).map(id), ...group.territoryIds])];
    lord.territoryCount = lord.territoryIds.length;
    ensureTerritoryGroups(lord);
    return { groupId: group.id, absorbedTerritories: [...selected], movedUnitIds: [...movedUnits],
      movedVassalIds: [...movedVassals], preservedDungeonTerritoryIds: Object.keys(object(group.dungeonLayouts)),
      apMultiplier: territoryGroupAPMultiplier(lord) };
  }

  function resolveTerritoryCoreDestruction(world, options = {}) {
    const lord = options.defendingLord;
    const territoryId = id(options.territoryId);
    if (!lord?.id || !territoryId) throw new Error('A defending Demon Lord and territory ID are required.');
    const isVassal = unit => !!unit && (
      unit._raidMemberType === 'vassal' || unit.isVassal === true || unit.vassal === true
    );
    const isDemonLord = unit => !!unit && (
      unit.isDemonLord === true || unit._raidMemberType === 'demon_lord' || id(unit.id) === id(lord.id)
    );
    const locationOf = unit => id(unit?.territoryId || unit?.stationTerritoryId ||
      unit?.assignedTerritoryId || unit?.homeTerritoryId);
    const holdings = [...new Set(list(lord.territoryIds).map(id).filter(Boolean))];
    if (!holdings.includes(territoryId)) throw new Error('The Demon Lord does not own the selected territory.');
    const killerType = id(options.killerType);
    const unitsAtTerritory = list(options.unitsAtTerritory);
    const isHuman = killerType === 'human_party';
    const isDemon = killerType === 'demon_lord_or_vassal';
    if (!isHuman && !isDemon) throw new Error('Core destruction must be attributed to a human party or a Demon Lord/Vassal.');
    const territoryWorld = options.world || world;
    if (isHuman && !options.liberatingCountryId) {
      throw new Error('The liberating human party country is required.');
    }
    const finalCore = options.allCoresDestroyed === true || holdings.length === 1;
    if (isHuman && finalCore) {
      const defeated = resolveDemonLordDefeat(world, {
        defeatedLord: lord, reason: 'human_last_core', killerType: 'human_party',
        liberatingCountryId: options.liberatingCountryId,
        unitsByTerritory: options.unitsByTerritory || { [territoryId]: unitsAtTerritory }
      });
      return { ...defeated, territoryId, coreDestroyed: true, finalCore: true };
    }
    if (isDemon && finalCore) {
      const allTerritories = holdings.slice();
      const unitsByTerritory = options.unitsByTerritory || { [territoryId]: unitsAtTerritory };
      const defeated = resolveDemonLordDefeat(world, {
        defeatedLord: lord, victoriousDemonLord: options.victoriousDemonLord,
        victorCountryId: options.victorCountryId, reason: options.allCoresDestroyed ? 'all_cores_destroyed' : 'all_territories_lost',
        killerType: 'demon_lord_or_vassal', remainingTerritories: allTerritories, registry: options.registry,
        unitsByTerritory, territoryChoice: options.territoryChoice, vassalId: options.vassalId,
        world: territoryWorld, day: options.day, turn: options.turn, resetDungeon: options.resetDungeon
      });
      return { ...defeated, territoryId, coreDestroyed: true, finalCore: true };
    }

    // Validate every condition that can reject the settlement before mutating
    // either Lord's holdings, group layout, or country sovereignty.
    const safeTile = id(options.nearestSafeTerritoryId || holdings.find(tile => tile !== territoryId) || '');
    if (!safeTile) throw new Error('A surviving Demon Lord needs an owned safe territory after a non-final core is destroyed.');
    const victor = isDemon ? options.victoriousDemonLord : null;
    const retainDivided = !!victor && options.territoryChoice === 'divided' &&
      canRetainDividedTerritories(victor, [territoryId], options);

    lord.territoryIds = holdings.filter(item => item !== territoryId);
    lord.territoryCount = lord.territoryIds.length;
    if (lord.territoryGroups) {
      lord.territoryGroups = lord.territoryGroups.map(group => ({
        ...group, territoryIds: list(group.territoryIds).filter(item => item !== territoryId)
      })).filter(group => group.territoryIds.length);
    }
    if (territoryWorld?.countries?.territoryCountry) {
      setTerritoryCountryOwner(territoryWorld, territoryId,
        id(options.liberatingCountryId || options.victorCountryId || victor?.countryId || victor?.id || ''),
        isHuman ? 'neutral' : 'chaos', options.registry);
    }
    if (isHuman && territoryWorld) {
      territoryWorld.owners = object(territoryWorld.owners);
      territoryWorld.owners[territoryId] = 'neutral';
      territoryWorld.territoryDemonLordOwners = object(territoryWorld.territoryDemonLordOwners);
      delete territoryWorld.territoryDemonLordOwners[territoryId];
    }
    // The surviving Lord and all surviving Vassals stationed with the destroyed
    // core must retreat to territory that remains under the Lord's control.
    {
      for (const vassal of list(lord.vassals)) {
        if (['dead', 'defeated', 'captured', 'imprisoned', 'released', 'retired', 'inactive'].includes(id(vassal?.status || 'loyal').toLowerCase()) ||
            Number(vassal?.hp ?? vassal?.maxHp ?? 1) <= 0) continue;
        const station = id(vassal.stationTerritoryId || vassal.territoryId || vassal.assignedTerritoryId);
        if (isHuman || station === territoryId) {
          vassal.stationTerritoryId = safeTile;
          vassal.territoryId = safeTile;
          vassal.assignedTerritoryId = safeTile;
        }
      }
      for (const member of list(lord.members)) {
        if (!isVassal(member)) continue;
        const station = id(member.stationTerritoryId || member.territoryId || member.assignedTerritoryId);
        if (isHuman || station === territoryId) {
          member.stationTerritoryId = safeTile;
          member.territoryId = safeTile;
          member.assignedTerritoryId = safeTile;
        }
      }
    }
    if (victor?.id) {
      if (retainDivided) {
        retainDividedTerritories(victor, [territoryId], { ...options, world: territoryWorld, day: options.day, inheritedUnits: [] });
      } else {
        absorbTerritories(victor, [territoryId], { ...options, world: territoryWorld, day: options.day });
      }
      if (territoryWorld) {
        territoryWorld.owners = object(territoryWorld.owners);
        territoryWorld.owners[territoryId] = 'chaos';
        territoryWorld.territoryDemonLordOwners = object(territoryWorld.territoryDemonLordOwners);
        territoryWorld.territoryDemonLordOwners[territoryId] = id(victor.id);
      }
    }

    // A non-final core destroys ordinary garrison troops at that location only.
    // Vassal characters survive and are returned to an owned territory; their
    // attached troop stacks remain ordinary troops and are destroyed with the core.
    const candidateUnits = [...new Map([
      ...list(options.unitsByTerritory?.[territoryId]), ...unitsAtTerritory
    ].filter(unit => unit && unit.id && !isVassal(unit) && !isDemonLord(unit))
      .map(unit => [id(unit.id), unit])).values()];
    const candidateIds = new Set(candidateUnits.map(unit => id(unit.id)));
    const ordinaryAtTile = unit => !!unit && !isVassal(unit) && !isDemonLord(unit) &&
      (candidateIds.has(id(unit.id)) || locationOf(unit) === territoryId);
    const deletedUnits = new Map();
    const markDeleted = unit => {
      if (!ordinaryAtTile(unit)) return;
      unit.status = 'dead';
      unit.hp = 0;
      if (unit.count != null) unit.count = 0;
      deletedUnits.set(id(unit.id), unit);
    };

    for (const member of list(lord.members)) {
      if (isVassal(member) && isHuman) {
        member.stationTerritoryId = safeTile;
        member.territoryId = safeTile;
        member.assignedTerritoryId = safeTile;
      } else {
        markDeleted(member);
      }
    }
    for (const member of list(lord.vassals)) {
      if (isHuman && member) {
        member.stationTerritoryId = safeTile;
        member.territoryId = safeTile;
        member.assignedTerritoryId = safeTile;
      } else {
        markDeleted(member);
      }
    }
    for (const unit of list(lord.units)) markDeleted(unit);
    lord.armies = lord.armies || { stacks: [] };
    for (const unit of list(lord.armies.stacks)) markDeleted(unit);
    for (const unit of deletedUnits.values()) unit.status = 'dead';

    if (id(lord.tileId) === territoryId || id(lord.currentTerritoryId) === territoryId) {
      lord.tileId = safeTile;
      lord.currentTerritoryId = safeTile;
    }
    return {
      territoryId, coreDestroyed: true, finalCore: false,
      deletedUnits: clone([...deletedUnits.values()]),
      returnedDemonLordTo: safeTile,
      remainingTerritories: [...lord.territoryIds]
    };
  }

  function canTargetParticipant(world, target, turn) {
    return !isProtectedFromOutside(world, target, turn);
  }

  return Object.freeze({
    VERSION, WAR_PARTY_LIMIT, DIVINE_WAR_TURNS, DIVINE_GRACE_TURNS, DIVINE_TRUCE_TURNS,
    HUMAN_PEACE_MIN_DAYS, TERRITORY_GROUP_LEVEL, GROUP_VASSAL_GRACE_DAYS, TERRITORY_GROUP_REVIEW_DAYS,
    ensure, declareDemonLordWar, declareHumanWar, getWar, activeWarsForLord,
    isWarActive, sideForParticipant, isWarOpponent, isProtectedFromOutside, isBilateralTruced, canAttack,
    canRegenerateAP, countDeployedWarParties, canDeployWarParty, registerWarParty,
    addCoalitionCountry, addWarMetrics, whitePeaceAcceptanceScore, offerWhitePeace,
    respondWhitePeace, transferPeaceGold, transferPeaceCurrency, transferPeaceIntelligence, transferPeaceParty, validatePeaceConcessions, applyPeaceConcessions,
    calculateWarSideStrength, resolveHumanHumanWar, resolveUrbanAssault,
    recordTerritoryChange, applyTerritorySettlement, setTerritoryCountryOwner, isTerritoryProtected, settleWar, processTurn,
    recordPopulationCasualties, applyOrderHomelandDefense, resolveDemonLordDefeat, ensureTerritoryGroups,
    groupForTerritory, createTerritoryGroup, stationVassal, territoryGroupAPMultiplier,
    effectiveMaximumAP, processTerritoryGroups, absorbTerritories,
    retainDividedTerritories, canRetainDividedTerritories, evaluateTerritoryDivision,
    canAcceptDemonLordSurrender, resolveDemonLordSurrender,
    evaluateTerritoryGroupRetention, consolidateTerritoryGroup, commandTerritoryGroups,
    resolveTerritoryCoreDestruction, canTargetParticipant
  });
});
