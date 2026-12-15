function point(value) { return value && typeof value.lat === 'number' && typeof value.lon === 'number' && isFinite(value.lat) && isFinite(value.lon) && Math.abs(value.lat)<=90 && Math.abs(value.lon)<=180; }
function distance(a,b) {
 if(!point(a)||!point(b))return Infinity;
 var rad=Math.PI/180,lat=(b.lat-a.lat)*rad,lon=(b.lon-a.lon)*rad;
 var h=Math.pow(Math.sin(lat/2),2)+Math.cos(a.lat*rad)*Math.cos(b.lat*rad)*Math.pow(Math.sin(lon/2),2);
 return 6371*2*Math.atan2(Math.sqrt(h),Math.sqrt(Math.max(0,1-h)));
}
function nearby(origin,coordinates,countryCode) {
 if(!origin || origin.countryCode!==countryCode || !origin.city || !/^https:\/\/www.wikidata.org\/wiki\/Q\d+$/.test(origin.source||''))return [];
 var km=distance(origin,coordinates);
 return km<=50?[{city:origin.city,distanceKm:Math.round(km*10)/10,source:origin.source}]:[];
}
module.exports={point:point,distance:distance,nearby:nearby};
