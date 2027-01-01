import test from 'node:test';import assert from 'node:assert/strict';
import {canAutoApplyUpdate,updateMessage} from '../arcade/pwa-update.mjs';
test('PWA updates reload only safe screens, never active game, duel, editor, karaoke, tools or online rooms',()=>{for(const view of ['home','games','multi','progress','help'])assert.equal(canAutoApplyUpdate({view}),true,view);for(const view of ['room','duel','partes','cruci','karaoke','tools','arcade','feel',undefined])assert.equal(canAutoApplyUpdate({view}),false,view);for(const pulsePhase of ['play','pause','feedback','done',undefined])assert.equal(canAutoApplyUpdate({view:'feel',pulsePhase}),false);assert.equal(canAutoApplyUpdate({view:'feel',pulsePhase:'intro'}),true)});
test('PWA updates never auto reload with foreground dialogs, typing, hidden tabs, or any ongoing room',()=>{for(const flags of [{room:true},{localRoom:true},{dialogOpen:true},{hidden:true},{editing:true}]){assert.equal(canAutoApplyUpdate({view:'home',...flags}),false);assert.equal(canAutoApplyUpdate({view:'feel',pulsePhase:'intro',...flags}),false)}assert.match(updateMessage({view:'feel'}),/Menú/);assert.match(updateMessage({view:'tools'}),/inicio/)});

test('Penales Copa protects aiming, preparing, defending, replay and feedback from automatic reload',()=>{
 for(const phase of ['help','shoot','save','defending','replay','outcome','result','classic'])assert.equal(canAutoApplyUpdate({view:'feel',pulsePhase:phase}),false,phase)
 assert.equal(canAutoApplyUpdate({view:'feel',pulsePhase:'intro'}),true)
})

test('Pizzería Festival update guard protects prep, oven, change, serving and results',()=>{
 for(const phase of ['help','prep','oven','cash','served','end','classic'])assert.equal(canAutoApplyUpdate({view:'feel',pulsePhase:phase}),false)
 assert.equal(canAutoApplyUpdate({view:'feel',pulsePhase:'intro'}),true)
})

test('Jardín protects study, active rounds, feedback and classic play from automatic reload',()=>{
 for(const phase of ['help','study','play','flight','feedback','done','classic'])assert.equal(canAutoApplyUpdate({view:'feel',pulsePhase:phase}),false)
 assert.equal(canAutoApplyUpdate({view:'feel',pulsePhase:'intro'}),true)
})

test('Aurora protects drafts, gallery, export and challenge feedback from automatic reload',()=>{
 for(const phase of ['editor','gallery','export','challenge','done','classic','help'])assert.equal(canAutoApplyUpdate({view:'feel',pulsePhase:phase}),false)
 assert.equal(canAutoApplyUpdate({view:'feel',pulsePhase:'intro'}),true)
})

test('El último tren protects active evidence, timeline, feedback and review from automatic reload',()=>{
 for(const phase of ['brief','task','feedback','done','review','classic','help'])assert.equal(canAutoApplyUpdate({view:'feel',pulsePhase:phase}),false)
 assert.equal(canAutoApplyUpdate({view:'feel',pulsePhase:'intro'}),true)
})
