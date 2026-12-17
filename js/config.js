// Mini App sozlamalari
window.SHOP_CONFIG = {
  // Mahsulotlar ro'yxati joylashgan fayl
  catalogUrl: 'catalog.json',

  // Ixtiyoriy. Bot serverining buyurtma qabul qiluvchi manzili, masalan:
  //   'https://nilufar-bot.onrender.com/api/order'
  // Bo'sh qoldirilsa, buyurtma botdagi «Do'konni ochish» tugmasi orqali (sendData) yuboriladi.
  // To'ldirilsa, do'konni menyu tugmasidan yoki havoladan ochganda ham buyurtma berish mumkin bo'ladi.
  apiUrl: '',

  // Ixtiyoriy. Mini App'ning to'g'ridan-to'g'ri havolasi (BotFather → /newapp), masalan:
  //   'https://t.me/NilufarShoesBot/shop'
  // To'ldirilsa, mahsulot sahifasida «Ulashish» tugmasi chiqadi va havola shu mahsulotni ochadi.
  // Havoladan ochilgan do'kondan buyurtma berish uchun apiUrl ham to'ldirilgan bo'lishi kerak.
  shareUrl: '',

  // Botning username'i (@ belgisisiz). Do'kon chatdagi menyu tugmasidan ochilganda buyurtmani
  // yuborish uchun mijoz shu botga o'tkaziladi va bot «Buyurtmani yuborish» tugmasini beradi.
  botUsername: 'NIlufarshoesbot',
};
