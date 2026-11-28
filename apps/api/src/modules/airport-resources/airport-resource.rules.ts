export const activeAllocationStatuses=['planned','confirmed','active'] as const;
export const allocationTransitions:Record<string,readonly string[]>={planned:['confirmed','cancelled'],confirmed:['active','cancelled'],active:['released'],released:[],cancelled:[]};
export function isAllowedAllocationTransition(from:string,to:string):boolean{return allocationTransitions[from]?.includes(to)??false;}
export function overlaps(start:Date,end:Date,otherStart:Date,otherEnd:Date):boolean{return start<otherEnd&&end>otherStart;}
export function hasAllocationConflict(existing:Array<{startAt:Date;endAt:Date}>,start:Date,end:Date):boolean{return existing.some(item=>overlaps(start,end,item.startAt,item.endAt));}
