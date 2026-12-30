import {calculateMap} from './bass-map.js';
self.onmessage=e=>{const {id,s,grid}=e.data;try{const values=calculateMap(s,grid);self.postMessage({id,values,grid},[values.buffer])}catch(err){self.postMessage({id,error:String(err)})}};
