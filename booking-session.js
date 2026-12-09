import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.4/firebase-app.js";
import { getDatabase } from "https://www.gstatic.com/firebasejs/10.12.4/firebase-database.js";
const app=initializeApp({
      apiKey: "AIzaSyA9EdglxWetAv81qe1GnwlMf7HbPccjXxQ",
      authDomain: "tourthelakes-1e165.firebaseapp.com",
      databaseURL: "https://tourthelakes-1e165-default-rtdb.firebaseio.com",
      projectId: "tourthelakes-1e165",
      storageBucket: "tourthelakes-1e165.firebasestorage.app",
      messagingSenderId: "470758171431",
      appId: "1:470758171431:web:f06dd39b0f15b63b2bff02",
      measurementId: "G-W6JY1LZXTP"
    }, "ttl-public-booking");
export const db=getDatabase(app);
// Load booking-only Firebase services on the first reservation request.
let bookingPromise;
function bookingService(){
  if(!bookingPromise)bookingPromise=(async()=>{
    const [{getAuth,signInAnonymously,onAuthStateChanged},{getFunctions,httpsCallable}]=await Promise.all([
      import("https://www.gstatic.com/firebasejs/10.12.4/firebase-auth.js"),
      import("https://www.gstatic.com/firebasejs/10.12.4/firebase-functions.js")
    ]);
    const auth=getAuth(app);
    await new Promise((resolve,reject)=>{const off=onAuthStateChanged(auth,()=>{off();resolve();},reject);});
    if(!auth.currentUser)await signInAnonymously(auth);
    const functions=getFunctions(app,"europe-west2");
    return {reservation:httpsCallable(functions,"ttlReservation"),payment:httpsCallable(functions,"ttlPayment",{timeout:100000})};
  })().catch(e=>{bookingPromise=null;throw e;});
  return bookingPromise;
}
export async function reservation(data){const service=await bookingService();return (await service.reservation(data)).data;}
export async function payment(data){const service=await bookingService();return (await service.payment(data)).data;}
export function heldSeats(holds,now,exclude){return Object.entries(holds||{}).reduce((sum,[key,h])=>sum+(key!==exclude&&Number.isInteger(h?.quantity)&&h.quantity>0&&(h.paymentPending===true||Number(h.expiresAt)>now)?h.quantity:0),0);}
export const tours={"-P3ApAXZ9b6eS_ru-CSS":{name:"Six Lakes Splendour",page:"six-lakes.html",image:"images/DSC_0005.jpg",duration:"4 hours"},"-P3ArHAFv5y0stLzjk68":{name:"Central Lakes Villages",page:"lakes-villages.html",image:"images/DSC_0023.jpg",duration:"8 hours"},"-P3VBD4yGToF2opZvXbw":{name:"Beatrix Potter",page:"beatrix-potter.html",image:"images/Hill Top.jpeg",duration:"5 hours"}};
