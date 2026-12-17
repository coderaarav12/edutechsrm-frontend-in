"use client"

import { useEffect, useRef, useState } from "react"
import type { Map as LeafletMap, CircleMarker } from "leaflet"
import "leaflet/dist/leaflet.css"

type Position = {lat:number; lng:number}

export function CampusStreetMap({center,label,mode}:{center:Position;label:string;mode:"roadmap"|"satellite"}) {
  const container = useRef<HTMLDivElement>(null)
  const [view,setView] = useState<{map:LeafletMap;pin:CircleMarker; L:typeof import("leaflet")}>()
  const [attempt,retry] = useState(0)
  const [error,setError] = useState(false)
  useEffect(()=>{
    const el = container.current
    if (!el) return
    let disposed = false
    let map:LeafletMap | undefined
    const resize = new ResizeObserver(()=>map?.invalidateSize({pan:true,animate:false}))
    void import("leaflet").then(L=>{
      if(disposed) return
      map = L.map(el,{scrollWheelZoom:false,zoomSnap:1,minZoom:14,maxZoom:19,attributionControl:false})
      L.control.attribution({prefix:false}).addTo(map)
      const pin = L.circleMarker([0,0],{radius:9,weight:3,color:"white",fillColor:"#6b32da",fillOpacity:1})
      resize.observe(el)
      setView({map,pin,L})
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
  useEffect(()=>{
    if (!view) return
    const {map,L} = view
    setError(false)
    const satellite = mode === "satellite"
    const layer = L.tileLayer(satellite
      ? "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
      : "https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom:19,
      attribution:satellite
        ? 'Imagery &copy; <a href="https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9">Esri</a>, Vantor, Earthstar Geographics, GIS User Community'
        : '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    })
    const failed = () => setError(true)
    layer.on("tileerror",failed).addTo(map)
    return ()=>{ layer.off("tileerror",failed).remove() }
  },[view,mode,attempt])
  return <>
    <div className="street-map" ref={container} role="region" aria-label={"Campus map, "+label} />
    {error && <button type="button" className="map-backup" onClick={()=>view ? retry(n=>n+1) : window.location.reload()}>Map failed to load · Retry</button>}
  </>
}
