
let scanner = null;
let scanning = false;
let selectedDeviceId = null;
const startBtn = document.getElementById('startBtn');
const stopBtn = document.getElementById('stopBtn');
const statusDiv = document.getElementById('status');
const cameraSelect = document.getElementById('cameraSelect');

function updateStatus(message, type) {
  statusDiv.textContent = message;
  statusDiv.className = 'status ' + type;
}

async function startCamera() {
  try {
    updateStatus('Iniciando escáner...', 'info');
    
    if (!scanner) {
      scanner = new Html5Qrcode("video");
    }

    const config = {
      fps: 10,
      qrbox: { width: 250, height: 250 },
      aspectRatio: 1.0,
      formatsToSupport: [
        Html5QrcodeSupportedFormats.QR_CODE,
        Html5QrcodeSupportedFormats.EAN_13,
        Html5QrcodeSupportedFormats.EAN_8,
        Html5QrcodeSupportedFormats.CODE_128,
        Html5QrcodeSupportedFormats.CODE_39,
        Html5QrcodeSupportedFormats.UPC_A,
        Html5QrcodeSupportedFormats.UPC_E
      ]
    };

    const cameraId = selectedDeviceId || { facingMode: "environment" };

    await scanner.start(
      cameraId,
      config,
      (decodedText, decodedResult) => {
        handleDetection(decodedText, decodedResult);
      },
      (errorMessage) => {}
    );

    scanning = true;
    startBtn.disabled = true;
    stopBtn.disabled = false;
    updateStatus('✓ Escaneando... Apunta al código', 'scanning');

  } catch (error) {
    updateStatus('❌ Error: ' + error, 'error');
    console.error('Error:', error);
    scanning = false;
    startBtn.disabled = false;
    stopBtn.disabled = true;
  }
}

async function stopCamera() {
  try {
    if (scanner && scanning) {
      await scanner.stop();
      scanning = false;
    }
    startBtn.disabled = false;
    stopBtn.disabled = true;
    updateStatus('Cámara detenida', 'info');
  } catch (error) {
    console.error('Error al detener:', error);
  }
}

let lastDetectedCode = '';
let lastDetectionTime = 0;

function handleDetection(decodedText, decodedResult) {
  const now = Date.now();
  
  if (decodedText === lastDetectedCode && (now - lastDetectionTime) < 3000) {
    return;
  }
  
  lastDetectedCode = decodedText;
  lastDetectionTime = now;
  
  const format = decodedResult.result.format?.formatName || 'CÓDIGO';
  let typeName = format.includes('QR') ? 'QR Code' : 'Código de Barras (' + format + ')';
  
  if (typeof Swal !== 'undefined') {
    Swal.fire({
      title: '✓ ' + typeName + ' Detectado',
      html: '<div style="word-break: break-all; font-family: monospace; font-size: 18px; background: #f5f5f5; padding: 15px; border-radius: 8px; margin: 10px 0;">' + decodedText + '</div>',
      icon: 'success',
      timer: 5000,
      timerProgressBar: true,
      showConfirmButton: true,
      confirmButtonText: 'Copiar',
      confirmButtonColor: '#667eea',
      showCancelButton: true,
      cancelButtonText: 'Cerrar',
      heightAuto: false
    }).then((result) => {
      if (result.isConfirmed) {
        navigator.clipboard.writeText(decodedText).then(() => {
          Swal.fire({
            title: '¡Copiado!',
            text: 'Código copiado al portapapeles',
            icon: 'success',
            timer: 1500,
            showConfirmButton: false,
            heightAuto: false
          });
        }).catch(() => {
          alert('Código: ' + decodedText);
        });
      }
    });
  } else {
    alert(typeName + ' Detectado:\n\n' + decodedText);
  }
  
  updateStatus('✓ ' + typeName + ' detectado!', 'success');
}

async function listCameras() {
  try {
    const devices = await Html5Qrcode.getCameras();
    
    cameraSelect.innerHTML = '';
    
    if (devices.length === 0) {
      cameraSelect.innerHTML = '<option value="">No se encontraron cámaras</option>';
      updateStatus('❌ No se encontraron cámaras', 'error');
      return;
    }
    
    devices.forEach((device, index) => {
      const option = document.createElement('option');
      option.value = device.id;
      let label = device.label || 'Cámara ' + (index + 1);
      const labelLower = label.toLowerCase();
      
      const isBack = labelLower.includes('back') || labelLower.includes('trasera') || labelLower.includes('rear') || labelLower.includes('environment');
      const isMacro = labelLower.includes('macro');
      const isWide = labelLower.includes('wide') || labelLower.includes('ultra');
      
      if (isMacro) label += ' [MACRO]';
      else if (isWide) label += ' [WIDE]';
      else if (isBack) label += ' [PRINCIPAL]';
      
      option.textContent = label;
      
      if (isBack && !isMacro && !isWide) {
        option.selected = true;
        selectedDeviceId = device.id;
      }
      
      cameraSelect.appendChild(option);
    });
    
    if (!selectedDeviceId && devices.length > 0) {
      selectedDeviceId = devices[0].id;
      cameraSelect.selectedIndex = 0;
    }
    
    updateStatus('✓ ' + devices.length + ' cámara(s) disponible(s)', 'info');
  } catch (error) {
    cameraSelect.innerHTML = '<option value="">Error al listar cámaras</option>';
    updateStatus('❌ Error: ' + error, 'error');
  }
}

cameraSelect.addEventListener('change', async (e) => {
  selectedDeviceId = e.target.value;
  if (scanning) {
    await stopCamera();
    setTimeout(() => startCamera(), 500);
  }
});

startBtn.addEventListener('click', startCamera);
stopBtn.addEventListener('click', stopCamera);

window.addEventListener('load', () => {
  listCameras();
});
