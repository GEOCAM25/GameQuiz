import test from 'node:test'
import assert from 'node:assert/strict'
import {answerShortcut,roundHTML} from '../arcade/round.mjs'
test('las teclas corresponden a las letras visibles y no interfieren con la edición o los atajos del navegador',()=>{
 for(const key of '1234abcdABCD')assert.equal(answerShortcut({key}),'1234abcdABCD'.indexOf(key)%4)
 for(const key of ['','0','5','F1','Tab',' '])assert.equal(answerShortcut({key}),-1)
 for(const modifier of ['ctrlKey','metaKey','altKey','isComposing','repeat'])assert.equal(answerShortcut({key:'a',[modifier]:true}),-1)
 assert.equal(answerShortcut({key:'A',target:{isContentEditable:true}}),-1)
})
test('trivia distingue opciones largas y revela el desglose y la racha solo al acabar',()=>{
 const room={code:'SOLO',phase:'playing',index:2,total:8,history:[],settings:{mode:'trivia'},players:[{id:'me',score:1600,streak:3}],me:'me',hostId:'me',question:{kind:'trivia',prompt:'Pregunta',options:['uno','dos','tres','cuatro'],answer:1,explanation:'Bien'}}
 const html=roundHTML(room,false)
 assert.match(html,/short-choices/);assert.match(html,/aria-keyshortcuts="2 B"/);assert.doesNotMatch(html,/breakdown|seguidas/)
 room.question.options[0]='Opción extensa que necesita más espacio en el teléfono'
 room.phase='reveal';room.myAnswer={value:1,correct:true,points:960,basePoints:800,speedBonus:100,streakBonus:60}
 const result=roundHTML(room,false)
 assert.doesNotMatch(result,/short-choices/);assert.match(result,/¡3 seguidas!/);assert.match(result,/Racha <b>\+60/);assert.match(result,/\+960 pts/)
})
