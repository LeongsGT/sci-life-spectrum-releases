import{a as t}from"./vendor-react-Cn0NSfl6.js";const e=new Map;function a(a,s){const[n,o]=t.useState(()=>e.has(a)?e.get(a):s);return[n,t.useCallback(t=>{e.set(a,t),o(t)},[a])]}export{a as u};
