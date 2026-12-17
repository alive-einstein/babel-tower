import {render} from './choir.js'

const song=render()
self.postMessage(song,[song.left.buffer,song.right.buffer])
