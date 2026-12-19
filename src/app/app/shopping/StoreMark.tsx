"use client";
import {useState} from "react";
import styles from "./shop.module.css";
export default function StoreMark({logo,name}:{logo?:string;name:string}){
 const [failed,setFailed]=useState(false);
 return <span className={styles.mark} aria-hidden="true">{logo && !failed ? <img className={styles.brand} src={logo} loading="lazy" decoding="async" alt="" onError={()=>setFailed(true)} referrerPolicy="no-referrer"/> : Array.from(name)[0]}</span>;
}
