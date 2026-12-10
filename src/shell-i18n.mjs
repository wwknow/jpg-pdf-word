// New shell-only copy. Does not change the reviewed core locale packs.
const labels = {
en:['Settings','Full width mode','Compact mode','Keyboard shortcuts','Search','Import','Export','Reset','Preview','Close','Record','Press a shortcut'],
zh:['设置','全宽模式','紧凑模式','键盘快捷键','搜索','导入','导出','重置','预览','关闭','录制','按下快捷键'],
'zh-TW':['設定','全寬模式','精簡模式','鍵盤快速鍵','搜尋','匯入','匯出','重設','預覽','關閉','錄製','按下快速鍵'],
ar:['الإعدادات','وضع العرض الكامل','الوضع المضغوط','اختصارات لوحة المفاتيح','بحث','استيراد','تصدير','إعادة تعيين','معاينة','إغلاق','تسجيل','اضغط اختصارًا'],
be:['Налады','Поўная шырыня','Кампактны рэжым','Спалучэнні клавіш','Пошук','Імпарт','Экспарт','Скінуць','Папярэдні прагляд','Закрыць','Запісаць','Націсніце спалучэнне'],
da:['Indstillinger','Fuld bredde','Kompakt visning','Tastaturgenveje','Søg','Importér','Eksportér','Nulstil','Forhåndsvisning','Luk','Optag','Tryk på en genvej'],
de:['Einstellungen','Volle Breite','Kompaktansicht','Tastenkombinationen','Suchen','Importieren','Exportieren','Zurücksetzen','Vorschau','Schließen','Aufzeichnen','Tastenkombination drücken'],
es:['Configuración','Ancho completo','Vista compacta','Atajos de teclado','Buscar','Importar','Exportar','Restablecer','Vista previa','Cerrar','Grabar','Pulsa un atajo'],
fr:['Paramètres','Pleine largeur','Affichage compact','Raccourcis clavier','Rechercher','Importer','Exporter','Réinitialiser','Aperçu','Fermer','Enregistrer','Appuyez sur un raccourci'],
id:['Pengaturan','Lebar penuh','Tampilan ringkas','Pintasan keyboard','Cari','Impor','Ekspor','Atur ulang','Pratinjau','Tutup','Rekam','Tekan pintasan'],
it:['Impostazioni','Larghezza piena','Vista compatta','Scorciatoie da tastiera','Cerca','Importa','Esporta','Ripristina','Anteprima','Chiudi','Registra','Premi una scorciatoia'],
nl:['Instellingen','Volledige breedte','Compacte weergave','Sneltoetsen','Zoeken','Importeren','Exporteren','Herstellen','Voorbeeld','Sluiten','Opnemen','Druk een sneltoets in'],
pt:['Configurações','Largura total','Vista compacta','Atalhos de teclado','Pesquisar','Importar','Exportar','Redefinir','Pré-visualização','Fechar','Gravar','Pressione um atalho'],
tr:['Ayarlar','Tam genişlik','Kompakt görünüm','Klavye kısayolları','Ara','İçe aktar','Dışa aktar','Sıfırla','Önizleme','Kapat','Kaydet','Bir kısayola basın'],
vi:['Cài đặt','Chiều rộng tối đa','Chế độ thu gọn','Phím tắt','Tìm kiếm','Nhập','Xuất','Đặt lại','Xem trước','Đóng','Ghi','Nhấn phím tắt']
};
export const shellText = (lang,index) => index===12 ? (downloads[lang] || downloads.en) : (labels[lang] || labels.en)[index];
export const supportedShellLanguages = Object.keys(labels);
const downloads={en:'Download',zh:'下载','zh-TW':'下載',ar:'تنزيل',be:'Спампаваць',da:'Download',de:'Herunterladen',es:'Descargar',fr:'Télécharger',id:'Unduh',it:'Scarica',nl:'Downloaden',pt:'Baixar',tr:'İndir',vi:'Tải xuống'};
