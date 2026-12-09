// Source schedules are candidates, not timed transfer assignments.
export function inboundDistributionCandidates(routes,destinationId){
 return routes.filter(r=>r.inboundDistribution&&r.inboundDistribution.hubCityId!==destinationId&&r.inboundDistribution.stops.some(s=>s.cityId===destinationId)).map(r=>({routeId:r.id,name:r.name,hub:r.inboundDistribution.hubCity,departure:r.inboundDistribution.departure,days:r.inboundDistribution.daysLabel,source:r.inboundDistribution.source,issues:r.inboundDistribution.geometryIssues.length,assignmentConfirmed:false}));
}
export function inboundBoardingStops(route,originId){
 return (route.inboundReturn?.stops||[]).filter(s=>s.cityId===originId);
}
