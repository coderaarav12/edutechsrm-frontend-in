"use client"

import { useEffect, useRef, useState } from "react"
import type { Map as LeafletMap, CircleMarker } from "leaflet"
import "leaflet/dist/leaflet.css"

type Position = {lat:number; lng:number}

export function CampusStreetMap({center,label}:{center:Position;label:string}) {
  const container = useRef<HTMLDivElement>(null)
  const [view,setView] = useState<{map:LeafletMap;pin:CircleMarker}>()
  const [error,setError] = useState(false)
  useEffect(()=>{
    const el = container.current
    if (!el) return
    let disposed = false
    let map:LeafletMap | undefined
    const resize = new ResizeObserver(()=>map?.invalidateSize({pan:false}))
    void import("leaflet").then(L=>{
      if(disposed) return
      map = L.map(el,{scrollWheelZoom:false,zoomSnap:1,attributionControl:false})
      L.control.attribution({prefix:false}).addTo(map)
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{
        maxZoom:19, attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).on("tileerror",()=>setError(true)).on("tileload",()=>setError(false)).addTo(map)
      const pin = L.circleMarker([0,0],{radius:9,weight:3,color:"white",fillColor:"#6b32da",fillOpacity:1})
      resize.observe(el)
      setView({map,pin})
    }).catch(()=>{if(!disposed)setError(true)})
    return ()=>{disposed=true;resize.disconnect();map?.remove()}
  },[])
  useEffect(()=>{
    if(!view) return
    const {map,pin} = view
    map.setView(center,17,{animate:false})
    pin.setLatLng(center).addTo(map)
    const caption = document.createElement("strong")
    caption.textContent = label
    pin.unbindTooltip().bindTooltip(caption,{direction:"top",offset:[0,-12],permanent:true})
  },[view,center,label])
  return <>
    <div className="street-map" ref={container} role="region" aria-label={"Campus map, "+label} />
    {error && <a className="map-backup" target="_blank" rel="noopener noreferrer"
      href={"https://www.google.com/maps?q="+center.lat+","+center.lng}>Open in Google Maps ↗</a>}
  </>
}
