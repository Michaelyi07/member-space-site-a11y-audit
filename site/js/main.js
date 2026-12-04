// 表单校验与交互（官网桩）
document.addEventListener('DOMContentLoaded', function () {
  var form = document.getElementById('apply-form');
  if (!form) return;

  function setError(id, text) {
    var box = document.getElementById(id);
    box.textContent = text;
    box.classList.add('show');
  }
  function clearErrors() {
    var boxes = form.querySelectorAll('.error-msg');
    for (var i = 0; i < boxes.length; i++) { boxes[i].textContent = ''; boxes[i].classList.remove('show'); }
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    clearErrors();
    var ok = true;
    var company = document.getElementById('company');
    var phone = document.getElementById('phone');
    var need = document.getElementById('space-need');

    if (!company.value.trim()) { setError('err-company', '请填写企业名称'); ok = false; }
    if (!phone.value.trim()) { setError('err-phone', '请填写联系手机号'); ok = false; }
    else if (!/^1\d{10}$/.test(phone.value.trim())) { setError('err-phone', '手机号格式不正确'); ok = false; }
    if (!need.value) { setError('err-space-need', '请选择空间需求'); ok = false; }

    if (ok) {
      form.style.display = 'none';
      document.getElementById('form-success').classList.add('show');
    }
  });
});
