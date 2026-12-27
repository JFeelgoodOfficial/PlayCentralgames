// Copies the game's rules beside the server code before a deploy, so the server checks scores
// with the same files the browser runs. firebase.json runs this. It works on any system.
const fs = require('fs')
const path = require('path')

const from = path.join(__dirname, '..', 'warbunny-game')
const to = path.join(__dirname, '..', 'functions', 'game')
fs.mkdirSync(to, { recursive: true })
for (const f of ['levels.js', 'game.js']) fs.copyFileSync(path.join(from, f), path.join(to, f))
console.log('Copied the game rules into functions/game')
