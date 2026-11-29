import{a as t}from"./vendor-react-iE7PB1em.js";const e=new Map;function a(a,s){const[n,o]=t.useState(()=>e.has(a)?e.get(a):s);return[n,t.useCallback(t=>{e.set(a,t),o(t)},[a])]}export{a as u};
