// Debug script for documents table
window.forceShowTable = function() {
    const shell = document.createElement('div');
    shell.id = 'debugTable';
    shell.style.cssText = 'position:fixed;top:50px;left:50%;transform:translateX(-50%);z-index:10000;background:#fff;padding:20px;border:2px solid #ff0000;border-radius:8px;max-width:800px;';
    shell.innerHTML = '<h3 style="color:#ff0000;margin:0 0 10px 0;">DEBUG: Force Table Display</h3><table style="width:100%;border-collapse:collapse;"><thead><tr><th style="border:1px solid #ccc;padding:8px;">TT</th><th style="border:1px solid #ccc;padding:8px;">Số hiệu</th><th style="border:1px solid #ccc;padding:8px;">Ngày đến</th><th style="border:1px solid #ccc;padding:8px;">Trích yếu</th></tr></thead><tbody><tr><td style="border:1px solid #ccc;padding:8px;">1</td><td style="border:1px solid #ccc;padding:8px;">123/2025</td><td style="border:1px solid #ccc;padding:8px;">31/08/2025</td><td style="border:1px solid #ccc;padding:8px;">Văn bản test</td></tr></tbody></table><br><button onclick="document.getElementById(\'debugTable\').remove()" style="padding:8px 16px;background:#ff0000;color:#fff;border:none;border-radius:4px;cursor:pointer;">Đóng</button>';
    document.body.appendChild(shell);
    console.log('Debug table created');
};
