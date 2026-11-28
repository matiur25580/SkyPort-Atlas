import {Router} from 'express';
import {requirePermission} from '../identity/auth.middleware.js';
import {boardPassenger,checkInBooking,getCheckInEvents,listBoardingPasses} from './check-in.service.js';
import {checkInBookingIdSchema} from './check-in.validation.js';
export const checkInRouter=Router();
checkInRouter.post('/bookings/:bookingId/check-in',requirePermission('checkin:create'),async(req,res,next)=>{
 const p=checkInBookingIdSchema.safeParse(req.params.bookingId);if(!p.success||!req.tenant||!req.auth){res.status(400).json({success:false,error:{code:'VALIDATION_ERROR',message:'Invalid booking ID.'}});return;}
 try{const ownerUserId=req.tenant.permissions.includes('bookings:manage')?undefined:req.auth.userId;const d=await checkInBooking({organizationId:req.tenant.organizationId,bookingId:p.data,actorUserId:req.auth.userId,ownerUserId});
 if(!d){res.status(404).json({success:false,error:{code:'BOOKING_NOT_FOUND',message:'Confirmed booking not found.'}});return;}res.json({success:true,data:d});
 }catch(e){if(e instanceof Error&&['CheckInUnavailableError','TicketConsistencyError','BoardingPassVoidedError'].includes(e.name)){res.status(409).json({success:false,error:{code:e.name.replace(/Error$/,'').replace(/([A-Z])/g,'_$1').toUpperCase(),message:e.message}});return;}next(e);}
});
checkInRouter.get('/bookings/:bookingId/boarding-passes',requirePermission('checkin:read'),async(req,res,next)=>{
 const p=checkInBookingIdSchema.safeParse(req.params.bookingId);if(!p.success||!req.tenant||!req.auth){res.status(400).json({success:false,error:{code:'VALIDATION_ERROR',message:'Invalid booking ID.'}});return;}
 try{const ownerUserId=req.tenant.permissions.includes('bookings:manage')?undefined:req.auth.userId;const d=await listBoardingPasses({organizationId:req.tenant.organizationId,bookingId:p.data,ownerUserId});if(!d){res.status(404).json({success:false,error:{code:'BOOKING_NOT_FOUND',message:'Booking not found.'}});return;}res.json({success:true,data:d});}catch(e){next(e);}
});
checkInRouter.get('/bookings/:bookingId/check-in-events',requirePermission('checkin:read'),async(req,res,next)=>{
 const p=checkInBookingIdSchema.safeParse(req.params.bookingId);if(!p.success||!req.tenant||!req.auth){res.status(400).json({success:false,error:{code:'VALIDATION_ERROR',message:'Invalid booking ID.'}});return;}
 try{const ownerUserId=req.tenant.permissions.includes('bookings:manage')?undefined:req.auth.userId;const d=await getCheckInEvents({organizationId:req.tenant.organizationId,bookingId:p.data,ownerUserId});if(!d){res.status(404).json({success:false,error:{code:'BOOKING_NOT_FOUND',message:'Booking not found.'}});return;}res.json({success:true,data:d});}catch(e){next(e);}
});
checkInRouter.patch('/boarding-passes/:boardingPassId/board',requirePermission('boarding:manage'),async(req,res,next)=>{
 const p=checkInBookingIdSchema.safeParse(req.params.boardingPassId);if(!p.success||!req.tenant||!req.auth){res.status(400).json({success:false,error:{code:'VALIDATION_ERROR',message:'Invalid boarding pass ID.'}});return;}
 try{const d=await boardPassenger({organizationId:req.tenant.organizationId,boardingPassId:p.data,actorUserId:req.auth.userId});if(!d){res.status(404).json({success:false,error:{code:'BOARDING_PASS_NOT_FOUND',message:'Checked-in boarding pass not found.'}});return;}res.json({success:true,data:d});}
 catch(e){if(e instanceof Error&&e.name==='BoardingUnavailableError'){res.status(409).json({success:false,error:{code:'BOARDING_UNAVAILABLE',message:e.message}});return;}next(e);}
});
