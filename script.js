// ตั้งค่าตัวช่วยจัดรูปแบบเงิน
const fmt = new Intl.NumberFormat('th-TH', {
  style: 'currency',
  currency: 'THB',
  minimumFractionDigits: 2
});

// ดึง element ที่ใช้บ่อย
const planRadios = document.querySelectorAll('input[name="plan"]');
const invoiceType = document.getElementById('invoiceType');
const taxIdField = document.getElementById('taxIdField');
const agree = document.getElementById('agree');
const payBtn = document.getElementById('payBtn');

const sumPlan = document.getElementById('sumPlan');
const sumPrice = document.getElementById('sumPrice');
const sumDiscountRow = document.getElementById('sumDiscountRow');
const sumDiscount = document.getElementById('sumDiscount');
const sumVat = document.getElementById('sumVat');
const sumTotal = document.getElementById('sumTotal');

const panels = {
  transfer: document.getElementById('panel-transfer'),
  qr: document.getElementById('panel-qr')
};

// --------------------------
// จัดการ Tabs (วิธีชำระเงิน)
// --------------------------
document.querySelectorAll('.tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    const name = tab.dataset.tab;
    Object.keys(panels).forEach(k => panels[k].style.display = (k === name ? 'block' : 'none'));
  });
});

// --------------------------
// สลับฟิลด์เลขภาษีเมื่อต้องการออกใบกำกับนิติบุคคล
// --------------------------
invoiceType.addEventListener('change', () => {
  taxIdField.style.display = invoiceType.value === 'COMPANY' ? 'block' : 'none';
});

// --------------------------
// ปุ่มคัดลอกเลขบัญชี
// --------------------------
document.getElementById('copyAcc').addEventListener('click', async () => {
  await navigator.clipboard.writeText('123-4-56789-0');
  toast('คัดลอกเลขบัญชีแล้ว');
});

// --------------------------
// ปุ่มดาวน์โหลด QR (จำลอง)
// --------------------------
document.getElementById('downloadQr').addEventListener('click', () => {
  const blob = new Blob(['QR PLACEHOLDER'], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'qr-placeholder.txt';
  a.click();
  URL.revokeObjectURL(url);
});

// --------------------------
// เปลี่ยนแพ็กเกจโฆษณา => คำนวณราคาใหม่
// --------------------------
planRadios.forEach(r => r.addEventListener('change', recalc));

// ดึงข้อมูลแพ็กเกจที่เลือก
function getSelectedPlan() {
  const r = [...planRadios].find(x => x.checked);
  const price = parseFloat(r.dataset.price);
  const label = r.parentElement.innerText.replace(/^[\s\S]*?\s/, '').trim();
  return { price, label };
}

// คำนวณราคา
function recalc() {
  const { price, label } = getSelectedPlan();
  const discount = 0;
  const vatBase = price - discount;
  const vat = vatBase * 0.07;
  const total = vatBase + vat;

  sumPlan.textContent = label;
  sumPrice.textContent = fmt.format(price);
  sumDiscountRow.style.display = 'none';
  sumDiscount.textContent = '-' + fmt.format(discount);
  sumVat.textContent = fmt.format(vat);
  sumTotal.textContent = fmt.format(total);
}
recalc();

// --------------------------
// เปิดปุ่มชำระเงินเมื่อผู้ใช้ติ๊กยอมรับข้อตกลง
// --------------------------
agree.addEventListener('change', () => {
  payBtn.disabled = !agree.checked;
});

// --------------------------
// ปุ่ม “ชำระเงินตอนนี้” (จำลองระบบ)
// --------------------------
payBtn.addEventListener('click', () => {
  if (!validate()) return;
  payBtn.disabled = true;
  payBtn.textContent = 'กำลังดำเนินการ...';
  setTimeout(() => {
    payBtn.textContent = 'ชำระเงินสำเร็จ ✅';
    toast('ขอบคุณที่ชำระเงิน ระบบได้ส่งใบเสร็จไปยังอีเมลแล้ว');
  }, 800);
});

// --------------------------
// ปุ่ม “บันทึกร่าง”
// --------------------------
document.getElementById('saveDraft').addEventListener('click', () => {
  const data = collectData();
  localStorage.setItem('adpay-draft', JSON.stringify(data));
  toast('บันทึกร่างแล้ว');
});

// --------------------------
// เก็บข้อมูลลง localStorage
// --------------------------
function collectData() {
  const { price, label } = getSelectedPlan();
  return {
    plan: label,
    price,
    invoiceType: invoiceType.value,
    taxId: document.getElementById('taxId').value,
    fullName: document.getElementById('fullName').value,
    email: document.getElementById('email').value,
    address: document.getElementById('address').value
  };
}

// --------------------------
// ตรวจสอบข้อมูลก่อนชำระเงิน
// --------------------------
function validate() {
  const errs = [];
  const name = document.getElementById('fullName').value.trim();
  const email = document.getElementById('email').value.trim();
  const addr = document.getElementById('address').value.trim();

  if (!name) errs.push('กรุณากรอกชื่อสำหรับออกใบเสร็จ');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) errs.push('อีเมลไม่ถูกต้อง');
  if (!addr) errs.push('กรุณากรอกที่อยู่สำหรับออกใบเสร็จ');
  if (!agree.checked) errs.push('กรุณายอมรับข้อตกลงก่อนชำระเงิน');
  if (invoiceType.value === 'COMPANY' && !document.getElementById('taxId').value.trim())
    errs.push('กรอกเลขผู้เสียภาษีสำหรับนิติบุคคล');

  if (errs.length) {
    toast(errs[0], true);
    return false;
  }
  return true;
}

// --------------------------
// ฟังก์ชัน Toast แจ้งเตือน
// --------------------------
function toast(msg, danger) {
  let el = document.getElementById('toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'toast';
    document.body.appendChild(el);
    Object.assign(el.style, {
      position: 'fixed',
      bottom: '24px',
      right: '24px',
      padding: '12px 14px',
      borderRadius: '12px',
      background: danger
        ? 'linear-gradient(135deg,#b91c1c,#ef4444)'
        : 'linear-gradient(135deg,var(--red-600),var(--red-500))',
      color: '#fff',
      boxShadow: 'var(--shadow)',
      zIndex: 1000,
      maxWidth: '80vw'
    });
  }
  el.textContent = msg;
  el.style.opacity = '0';
  el.style.transform = 'translateY(12px)';
  el.animate(
    [
      { opacity: 0, transform: 'translateY(12px)' },
      { opacity: 1, transform: 'translateY(0)' }
    ],
    { duration: 160, fill: 'forwards' }
  );
  clearTimeout(el._t);
  el._t = setTimeout(() => {
    el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' });
  }, 2200);
}

// --------------------------
// ใส่ปีปัจจุบันใน footer
// --------------------------
document.getElementById('year').textContent = new Date().getFullYear();
