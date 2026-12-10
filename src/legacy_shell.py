"""Legacy layout interactions with existing WWKNOW visual styling."""
from html import escape as esc

def icon(name):
    paths = {

        "check": '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
        "user": '<circle cx="9" cy="7" r="4"/><path d="M2 21v-3a7 7 0 0 1 14 0v3M19 8v6m-3-3h6"/>',
        "shield": '<path d="m12 2 9 4v6c0 5-5 9-9 11-4-2-9-6-9-11V6z"/>',
        "coin": '<circle cx="12" cy="12" r="9"/><path d="M12 5v14M16 8H10a2.5 2.5 0 0 0 0 5h4a2.5 2.5 0 0 1 0 5H8"/>',
        "layers": '<path d="m3 8 9-5 9 5-9 5zM3 12l9 5 9-5M3 16l9 5 9-5"/>',
        "eye": '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
        "word": '<path d="M5 3h9l5 5v13H5zM14 3v6h5M8 12l2 5 2-4 2 4 2-5"/>',
        "sheet": '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M4 9h16M4 15h16M12 9v12"/>',
        "slides": '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M12 17v4m-4 0h8M8 9h8M8 12h5"/>',
        "photo": '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8" cy="9" r="2"/><path d="m4 18 5-5 3 3 4-5 4 6"/>',
        "book": '<path d="M12 5C8 2 4 3 3 4v16c3-1 6-1 9 1 3-2 6-2 9-1V4c-3-1-6-2-9 1zM12 5v16"/>',
        "chevron": '<path d="m6 9 6 6 6-6"/>',
        "menu": '<path d="M4 7h16M4 12h16M4 17h16"/>',
        "close": '<path d="M5 5l14 14M19 5L5 19"/>',
        "back": '<path d="m14 5-7 7 7 7M7 12h14"/>',
        "settings": '<circle cx="12" cy="12" r="4"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M19 5l-2 2M7 17l-2 2"/>',
        "organize": '<path d="M7 3h7l5 5v13H7zM14 3v6h5M10 13h6M10 17h6"/>',
        "convert": '<path d="M4 8h15m0 0-4-4m4 4-4 4M20 16H5m0 0 4-4m-4 4 4 4"/>',
        "edit": '<path d="M4 20h16M7 16l9-9 3 3-9 9H7zM14 9l3 3"/>'
    }
    return (
        '<svg viewBox="0 0 24 24" width="20" height="20" '
        'fill="none" stroke="currentColor" stroke-width="1.8" '
        'stroke-linecap="round" stroke-linejoin="round" '
        'aria-hidden="true">' + paths[name] + '</svg>'
    )


def render_catalog(cards, t):
    import re
    from urllib.parse import urlsplit

    card_map = {}

    for card in re.findall(
        r'<a class="card"[^>]*>.*?</a>', cards, re.S
    ):
        href = re.search(r'href="([^"]+)"', card).group(1)
        slug = urlsplit(href).path.rstrip('/').rsplit('/',1)[-1]
        assert slug not in card_map, slug
        card_map[slug] = card

    groups = [
        (t('Popular Tools','热门工具','熱門工具'),['pdf-workflow', 'pdf-multi-tool', 'merge-pdf', 'split-pdf', 'compress-pdf', 'edit-pdf', 'jpg-to-pdf', 'sign-pdf', 'crop-pdf', 'extract-pages', 'organize-pdf', 'delete-pages']),
        (t('Edit & Annotate','编辑与注释','編輯與註解'),['edit-pdf', 'bookmark', 'table-of-contents', 'page-numbers', 'bates-numbering', 'add-watermark', 'header-footer', 'invert-colors', 'scanner-effect', 'adjust-colors', 'background-color', 'text-color', 'sign-pdf', 'add-stamps', 'remove-annotations', 'crop-pdf', 'form-filler', 'form-creator', 'remove-blank-pages', 'add-image-to-pdf', 'redact-pdf']),
        (t('Convert to PDF','转换为 PDF','轉換為 PDF'),['image-to-pdf', 'jpg-to-pdf', 'png-to-pdf', 'webp-to-pdf', 'svg-to-pdf', 'bmp-to-pdf', 'heic-to-pdf', 'tiff-to-pdf', 'txt-to-pdf', 'markdown-to-pdf', 'json-to-pdf', 'odt-to-pdf', 'csv-to-pdf', 'rtf-to-pdf', 'word-to-pdf', 'excel-to-pdf', 'powerpoint-to-pdf', 'xps-to-pdf', 'mobi-to-pdf', 'epub-to-pdf', 'fb2-to-pdf', 'cbz-to-pdf', 'wpd-to-pdf', 'wps-to-pdf', 'xml-to-pdf', 'pages-to-pdf', 'odg-to-pdf', 'ods-to-pdf', 'odp-to-pdf', 'pub-to-pdf', 'vsd-to-pdf', 'psd-to-pdf', 'email-to-pdf', 'gif-to-pdf', 'avif-to-pdf', 'numbers-to-pdf', 'keynote-to-pdf']),
        (t('Convert from PDF','从 PDF 转换','從 PDF 轉換'),['pdf-to-jpg', 'pdf-to-png', 'pdf-to-webp', 'pdf-to-bmp', 'pdf-to-tiff', 'pdf-to-svg', 'pdf-to-csv', 'pdf-to-excel', 'pdf-to-greyscale', 'pdf-to-json', 'pdf-to-docx', 'extract-images', 'pdf-to-markdown', 'prepare-pdf-for-ai', 'pdf-to-text', 'pdf-to-pptx', 'pdf-form-export', 'image-to-text']),
        (t('Organize & Manage','组织与管理','組織與管理'),['ocr-pdf', 'merge-pdf', 'alternate-merge', 'organize-pdf', 'add-attachments', 'extract-attachments', 'edit-attachments', 'pdf-multi-tool', 'pdf-layers', 'extract-tables', 'split-pdf', 'divide-pages', 'extract-pages', 'delete-pages', 'add-blank-page', 'reverse-pages', 'rotate-pdf', 'rotate-custom', 'n-up-pdf', 'pdf-booklet', 'combine-single-page', 'view-metadata', 'edit-metadata', 'pdf-to-zip', 'compare-pdfs', 'posterize-pdf', 'searchable-pdf', 'image-to-searchable-pdf', 'remove-attachments', 'page-labels']),
        (t('Optimize & Repair','优化与修复','最佳化與修復'),['compress-pdf', 'pdf-to-pdfa', 'fix-page-size', 'linearize-pdf', 'page-dimensions', 'remove-restrictions', 'repair-pdf', 'rasterize-pdf', 'deskew-pdf', 'font-to-outline', 'pdf-structure-check', 'validate-pdfa', 'pdfua-remediate', 'validate-pdfua', 'validate-facturx']),
        (t('Secure PDF','PDF 安全','PDF 安全'),['encrypt-pdf', 'sanitize-pdf', 'decrypt-pdf', 'flatten-pdf', 'remove-metadata', 'change-permissions', 'digital-sign-pdf', 'validate-signature-pdf']),

    ]

    assert set(card_map) == {
        slug for _, slugs in groups for slug in slugs
    }

    output = '<div id="tool-grid" class="tool-catalog">'

    for i, (title, slugs) in enumerate(groups):
        output += (
            '<details class="category-group" id="category-'
            +str(i)+'" open>'
            '<summary class="category-header">'
            '<span>'+esc(title)+'</span>'
            '<svg class="category-chevron" viewBox="0 0 24 24" '
            'width="18" height="18" fill="none" '
            'stroke="currentColor" stroke-width="1.8" '
            'aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>'
            '</summary>'
            '<div class="grid category-tools">'
            +''.join(card_map[slug] for slug in slugs)
            +'</div></details>'
        )

    return output+'</div>'


def faq_pairs(t):
    return [
        (t('Is WWKNOW PDF free?','WWKNOW PDF 免费吗？','WWKNOW PDF 免費嗎？'),t('The tools are currently free to use. File and resource limits apply.','目前工具免费使用，但存在文件与资源限制。','目前工具免費使用，但存在檔案與資源限制。')),
        (t('Do files leave my device?', '文件会离开设备吗？', '檔案會離開裝置嗎？'), t('Most tools run locally. Office, formatted text and PDF compliance tools use an isolated server. Check the processing notice on each tool before selecting a file.', '多数工具在本地运行；Office、格式化文本和 PDF 合规工具使用隔离服务器。请先查看工具页面处理提示。', '多數工具在本機運行；Office、格式化文字及 PDF 合規工具使用隔離伺服器。請先查看工具頁面的處理提示。')),
        (t('Does it work on Mac, Windows and mobile?','支持 Mac、Windows 和手机吗？','支援 Mac、Windows 和手機嗎？'),t('Use a modern browser on Mac, Windows or mobile. Some tools depend on browser capabilities and available memory.','可在 Mac、Windows 和手机的现代浏览器使用，部分工具受浏览器能力及可用内存限制。','可在 Mac、Windows 和手機的現代瀏覽器使用，部分工具受瀏覽器能力及可用記憶體限制。')),
        (t('How does WWKNOW PDF address GDPR and privacy?','如何处理 GDPR 和隐私保护问题？','如何處理 GDPR 和隱私保護問題？'),t('Please consult our privacy policy for data processing details. We do not claim independent compliance certification.','请参阅隐私政策了解数据处理详情，我们不宣称已获得独立合规认证。','請參閱隱私政策了解資料處理詳情，我們不宣稱已獲得獨立合規認證。')),
        (t('Do you store or track files?','会存储或跟踪我的文件吗？','會儲存或追蹤我的檔案嗎？'),t('Local PDF and OCR tools process selected files in your browser. Office, formatted text, email, e-book, HEIC, XPS, vector export and PDF compliance tools send a file to our isolated server converter for temporary processing. We do not intentionally retain conversion files after processing; infrastructure may retain ordinary access logs. Theme preference is stored in the browser. Cloudflare may provide traffic measurement.','本地 PDF 和 OCR 工具在浏览器内处理文件。Office、格式化文本、邮件、电子书、HEIC、XPS、矢量导出及 PDF 合规工具将文件上传至本站隔离服务临时处理，不主动长期保留转换文件；基础设施可能保留普通访问日志。主题偏好保存在浏览器中。Cloudflare 可能提供访问统计。','本機 PDF 和 OCR 工具在瀏覽器內處理檔案。Office、格式化文字、郵件、電子書、HEIC、XPS、向量匯出及 PDF 合規工具將檔案上傳至本站隔離服務暫時處理，不主動長期保留轉換檔案；基礎設施可能保留一般存取記錄。主題偏好儲存在瀏覽器中。Cloudflare 可能提供流量統計。')),
        (t('What makes WWKNOW PDF different?','WWKNOW PDF 与其他工具有什么不同？','WWKNOW PDF 與其他工具有何不同？'),t('Choose a tool to organize, convert or edit documents. Most tools run in your browser; Office, formatted text, email, e-book, HEIC, XPS, vector export and PDF compliance tools upload files to our server. No account is required.','选择工具整理、转换或编辑文档。大部分工具在浏览器内处理；Office、格式化文本、邮件、电子书、HEIC、XPS、矢量导出及 PDF 合规工具上传至本站服务器，无需注册。','選擇工具整理、轉換或編輯文件。大部分工具在瀏覽器內處理；Office、格式化文字、郵件、電子書、HEIC、XPS、向量匯出及 PDF 合規工具上傳至本站伺服器，無需註冊。')),
        (t('How does browser processing protect files?','浏览器处理如何保护文件？','瀏覽器處理如何保護檔案？'),t('Check each tool’s processing notice before selecting a file. Local processing stays in the browser; server conversion requires sending the selected file to our service.','选择文件前请查看工具的处理提示。本地处理在浏览器内完成；服务器转换需要将选定文件发送至本站服务。','選取檔案前請查看工具的處理提示。本機處理在瀏覽器內完成；伺服器轉換需要將選定檔案傳送至本站服務。')),
        (t('Do you use cookies or analytics?','是否使用 Cookie 或分析服务？','是否使用 Cookie 或分析服務？'),t('Local PDF and OCR tools process selected files in your browser. Office, formatted text, email, e-book, HEIC, XPS, vector export and PDF compliance tools send a file to our isolated server converter for temporary processing. We do not intentionally retain conversion files after processing; infrastructure may retain ordinary access logs. Theme preference is stored in the browser. Cloudflare may provide traffic measurement.','本地 PDF 和 OCR 工具在浏览器内处理文件。Office、格式化文本、邮件、电子书、HEIC、XPS、矢量导出及 PDF 合规工具将文件上传至本站隔离服务临时处理，不主动长期保留转换文件；基础设施可能保留普通访问日志。主题偏好保存在浏览器中。Cloudflare 可能提供访问统计。','本機 PDF 和 OCR 工具在瀏覽器內處理檔案。Office、格式化文字、郵件、電子書、HEIC、XPS、向量匯出及 PDF 合規工具將檔案上傳至本站隔離服務暫時處理，不主動長期保留轉換檔案；基礎設施可能保留一般存取記錄。主題偏好儲存在瀏覽器中。Cloudflare 可能提供流量統計。')),
        (t('Why did a conversion fail?', '为什么转换失败？', '為什麼轉換失敗？'), t('Encrypted, damaged, large or unsupported files may fail. Try a supported format or a smaller document. Preserve the original.', '加密、损坏、超大或不受支持的文件可能失败。请使用支持的格式或较小的文档，保留原件。', '加密、損壞、超大或不受支援的檔案可能失敗。請使用支援的格式或較小的文件，保留原件。')),
        (t('Will editing preserve a digital signature?', '编辑后会保留数字签名吗？', '編輯後會保留數位簽章嗎？'), t('Editing may invalidate an existing digital signature. Preserve the signed original. A visible signature is not a certificate signature.', '编辑可能使原有数字签名失效，请保留签名原件。可见签名不等于证书签名。', '編輯可能使原有數位簽章失效，請保留簽署原件。可見簽名不等於憑證簽章。')),
        (t('Can scanned PDFs be converted to editable text?', '扫描件能转换为可编辑文字吗？', '掃描件能轉換為可編輯文字嗎？'), t('Use OCR for image-only documents. Review the recognized text; recognition and layout are not guaranteed.', '图片型文档请使用 OCR，并复核识别结果；不保证识别或版式完全正确。', '影像型文件請使用 OCR 並複核辨識結果；不保證辨識或版面完全正確。')),
    ]

def decorate(doc, slug, t, href, base):
    nav = [
        ("", t('Home','首页','首頁')),
        ("about", t("About", "关于我们", "關於我們")),
        ("contact", t("Contact", "联系我们", "聯絡我們")),
        ("tools", t("All tools", "全部工具", "全部工具")),
        ("faq", t("PDF tools FAQ", "PDF 工具常见问题", "PDF 工具常見問題"))
    ]

    links = "".join(
        '<a href="' + esc((href()+'#tools-header') if route=='tools' and slug=='' else href(route), quote=True) + '">'
        + esc(title) + '</a>'
        for route, title in nav
    )

    network_labels = {'en': 'AI Tools', 'zh': 'AI 工具导航', 'zh-TW': 'AI 工具導覽', 'de': 'KI-Tools', 'es': 'Herramientas IA', 'fr': 'Outils IA', 'it': 'Strumenti IA', 'pt': 'Ferramentas IA', 'nl': 'AI-tools', 'ar': 'أدوات الذكاء الاصطناعي', 'be': 'Інструменты ШІ', 'da': 'AI-værktøjer', 'id': 'Alat AI', 'tr': 'Yapay zekâ araçları', 'vi': 'Công cụ AI'}
    network_lang = __import__("re").search(r'<html\b[^>]*\blang="([^"]+)"', doc)
    network_label = network_labels.get(network_lang.group(1) if network_lang else "en", "AI Tools")
    links += '<a href="https://controlcn.com/">' + esc(network_label) + '</a>'

    desktop = (
        '<nav id="desktop-nav" class="desktop-nav" '
        'aria-label="Main navigation">' + links + '</nav>'
    )

    mobile = (
        '<nav id="mobile-menu" class="mobile-menu shell" '
        'aria-label="Mobile navigation" hidden>'
        + links + '</nav>'
    )

    menu_button = (
        '<button id="mobile-menu-button" type="button" '
        'class="control icon-button mobile-menu-button" '
        'aria-controls="mobile-menu" aria-expanded="false" '
        'aria-label="Menu">' + icon("menu") + '</button>'
    )

    settings_button = (
        '<button id="open-shortcuts-btn" type="button" '
        'class="control icon-button" '
        'aria-controls="shortcuts-modal" '
        'aria-haspopup="dialog" aria-label="Settings">'
        + icon("settings") + '</button>'
    )

    doc = doc.replace(
        '<header><div class="shell bar">',
        '<header id="site-header"><div class="shell bar">',
        1
    )

    doc = doc.replace(
        '<div class="actions">',
        desktop + '<div class="actions">' +
        (settings_button if slug != "" else "") + menu_button,
        1
    )

    doc = doc.replace(
        '</header><main class="shell">',
        mobile + '</header>' +
        '<main id="app" class="shell">',
        1
    )

    category_pages = {
        "", "tools", "pdf-converter", "pdf-editor",
        "pdf-merge-split", "pdf-security"
    }

    if slug == "":
        import re

        m = re.search(
            r'<section class="hero">(.*?)</section>',
            doc, re.S
        )
        assert m, "Homepage hero missing"

        search = re.search(
            r'<input id="search"[^>]*>',
            m.group(1)
        )
        assert search, "Tool search missing"

        intro = re.search(
            r'<p>(.*?)</p>', m.group(1), re.S
        )
        introduction = intro.group(0) if intro else ""

        hero = (
            '<section class="hero legacy-hero" id="hero-section">'
            '<h1><span class="hero-lead">'+esc(t('The Privacy-First','专为隐私打造的','專為隱私打造的'))+'</span> '
            '<span class="hero-pill">'+esc(t('PDF Toolkit','PDF 工具箱','PDF 工具箱'))+' '
            +icon('organize')+'</span></h1>'
            '<div class="hero-tags">'
            + ''.join(
                '<span class="hero-tag">'+icon('check')+' '
                +esc(x)+'</span>'
                for x in (t('No Signups','无需注册','無需註冊'), t('Unlimited Use','无限使用','無限使用'), t('Works Offline','离线可用','離線可用'))
            )
            + '</div>'
            '<a class="primary hero-cta" href="#tools-header">'
            +esc(t('Get started','立即开始','立即開始'))+' <span aria-hidden="true">→</span></a>'
            '<div class="hero-formats"><p>'+esc(t('Used by companies and people working at','被众多公司和个人信赖，包括','被眾多公司和個人信賴，包括'))+'</p>'
            '<div class="format-row">'+'<svg class="brand-mark" viewBox="0 0 24 24" fill="currentColor" role="img" aria-label="Google"><path d="M12.48 10.92v3.28h7.84c-.24 1.84-.853 3.187-1.787 4.133-1.147 1.147-2.933 2.4-6.053 2.4-4.827 0-8.6-3.893-8.6-8.72s3.773-8.72 8.6-8.72c2.6 0 4.507 1.027 5.907 2.347l2.307-2.307C18.747 1.44 16.133 0 12.48 0 5.867 0 .533 5.347.533 12S5.867 24 12.48 24c3.44 0 6.013-1.133 8.053-3.227 2.107-2.08 2.72-5.027 2.72-7.44 0-.733-.053-1.44-.16-2.133h-10.613z"/></svg><svg class="brand-mark" viewBox="0 0 24 24" fill="currentColor" role="img" aria-label="Microsoft"><path d="M0 0h11.377v11.372H0zM12.623 0H24v11.372H12.623zM0 12.623h11.377V24H0zM12.623 12.623H24V24H12.623z"/></svg><svg class="brand-mark" viewBox="0 0 24 24" fill="currentColor" role="img" aria-label="Reddit"><path d="M12 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0zm5.01 4.744c.688 0 1.25.561 1.25 1.249a1.25 1.25 0 0 1-2.498.056l-2.597-.547-.8 3.747c1.824.07 3.48.632 4.674 1.488.308-.309.73-.491 1.207-.491.968 0 1.754.786 1.754 1.754 0 .716-.435 1.333-1.01 1.614a3.111 3.111 0 0 1 .042.52c0 2.694-3.13 4.87-7.004 4.87-3.874 0-7.004-2.176-7.004-4.87 0-.183.015-.366.043-.534A1.748 1.748 0 0 1 4.028 12c0-.968.786-1.754 1.754-1.754.463 0 .898.196 1.207.49 1.207-.883 2.878-1.43 4.744-1.487l.885-4.182a.342.342 0 0 1 .14-.197.35.35 0 0 1 .238-.042l2.906.617a1.214 1.214 0 0 1 1.108-.701zM9.25 12C8.561 12 8 12.562 8 13.25c0 .687.561 1.248 1.25 1.248.687 0 1.248-.561 1.248-1.249 0-.688-.561-1.249-1.249-1.249zm5.5 0c-.687 0-1.248.561-1.248 1.25 0 .687.561 1.248 1.249 1.248.688 0 1.249-.561 1.249-1.249 0-.687-.562-1.249-1.25-1.249zm-5.466 3.99a.327.327 0 0 0-.231.094.33.33 0 0 0 0 .463c.842.842 2.484.913 2.961.913.477 0 2.105-.056 2.961-.913a.361.361 0 0 0 .029-.463.33.33 0 0 0-.464 0c-.547.533-1.684.73-2.512.73-.828 0-1.979-.196-2.512-.73a.326.326 0 0 0-.232-.095z"/></svg><svg class="brand-mark" viewBox="0 0 48 48" fill="currentColor" role="img" aria-label="Amazon"><path d="M25.4026553,25.9595294 C24.660417,27.4418824 23.3876054,28.3962353 22.0103725,28.7181176 C21.8015298,28.7181176 21.4826213,28.8225882 21.1637129,28.8225882 C18.835399,28.8225882 17.458166,27.0211765 17.458166,24.3727059 C17.458166,20.9788235 19.4703937,19.392 22.0103725,18.6465882 C23.3876054,18.3303529 24.9793255,18.2230588 26.5682233,18.2230588 L26.5682233,19.4964706 C26.5682233,21.9331765 26.6726447,23.8390588 25.4026553,25.9595294 L25.4026553,25.9595294 Z M26.5682233,13.3524706 C25.1909904,13.4569412 23.5992703,13.5614118 22.0103725,13.7703529 C19.574815,14.0922353 17.1392576,14.5157647 15.1298521,15.4701176 C11.2098182,17.0597647 8.55977364,20.4508235 8.55977364,25.4287059 C8.55977364,31.6856471 12.5842289,34.8621176 17.6726531,34.8621176 C19.3659723,34.8621176 20.7432053,34.6475294 22.0103725,34.3341176 C24.0282445,33.696 25.7187415,32.5298824 27.7309692,30.4094118 C28.8965372,31.9990588 29.2182679,32.7444706 31.2276733,34.4385882 C31.7582467,34.6475294 32.28882,34.6475294 32.7093276,34.3341176 C33.9821392,33.2724706 36.208854,31.3637647 37.3715998,30.3049412 C37.9021732,29.8814118 37.7977518,29.2432941 37.4760212,28.7181176 C36.3132753,27.2329412 35.1448851,25.9595294 35.1448851,23.0992941 L35.1448851,13.5614118 C35.1448851,9.53505882 35.4666157,5.82494118 32.5004849,3.072 C30.0649275,0.849882353 26.2493149,0 23.2831841,0 L22.0103725,0 C16.6115064,0.313411765 10.8937319,2.64564706 9.61809814,9.32329412 C9.40643324,10.1731765 10.0442501,10.4894118 10.4675799,10.5938824 L16.3998415,11.3364706 C17.0348362,11.2291765 17.3537447,10.6983529 17.458166,10.1731765 C17.9859172,7.84094118 19.8937235,6.67482353 22.0103725,6.46023529 L22.4365245,6.46023529 C23.7093361,6.46023529 25.086569,6.99105882 25.8259851,8.05270588 C26.6726447,9.32329412 26.5682233,11.0202353 26.5682233,12.5054118 L26.5682233,13.3524706 L26.5682233,13.3524706 Z"/><path d="M47.9943556,35.9463529 L47.9943556,35.9435294 C47.971778,35.4437647 47.8673567,35.0625882 47.658514,34.7463529 L47.6359364,34.7152941 L47.6105366,34.6842353 C47.3988717,34.4527059 47.1956734,34.3651765 46.9755419,34.2691765 C46.3179696,34.0150588 45.3612442,33.8795294 44.2097872,33.8767059 C43.382883,33.8767059 42.4713128,33.9557647 41.5540982,34.1562353 L41.551276,34.0941176 L40.6284171,34.4018824 L40.6114839,34.4103529 L40.0893771,34.5797647 L40.0893771,34.6023529 C39.47696,34.8564706 38.9209869,35.1727059 38.4045245,35.5482353 C38.0827939,35.7882353 37.8175072,36.1072941 37.8033962,36.5957647 C37.7949296,36.8611765 37.9303952,37.1661176 38.1533489,37.3468235 C38.3763025,37.5275294 38.6359448,37.5896471 38.8645429,37.5896471 C38.9181647,37.5896471 38.9689643,37.5868235 39.0141194,37.5783529 L39.0592746,37.5755294 L39.093141,37.5698824 C39.5446928,37.4738824 40.2022651,37.4089412 40.9727253,37.3016471 C41.6331198,37.2282353 42.3330251,37.1745882 42.9397978,37.1745882 C43.368772,37.1717647 43.7554132,37.2028235 44.0206999,37.2592941 C44.1533432,37.2875294 44.2521202,37.3214118 44.3057419,37.3496471 C44.3254973,37.3552941 44.3396083,37.3637647 44.3480749,37.3694118 C44.3593637,37.4061176 44.3762969,37.5021176 44.3734747,37.6348235 C44.3791191,38.1430588 44.164632,39.0861176 43.8683012,40.0065882 C43.5804369,40.9270588 43.2304843,41.8503529 42.999064,42.4630588 C42.94262,42.6042353 42.9059314,42.7595294 42.9059314,42.9289412 C42.900287,43.1745882 43.0018862,43.4738824 43.2163733,43.6715294 C43.425216,43.8691765 43.696147,43.9482353 43.9219229,43.9482353 L43.9332117,43.9482353 C44.2718756,43.9454118 44.5597398,43.8098824 44.8080933,43.6150588 C47.1505182,41.5087059 47.9661336,38.1430588 48,36.2484706 L47.9943556,35.9463529 Z M41.0489247,38.8658824 C40.8090378,38.8630588 40.5635065,38.9195294 40.3349084,39.0268235 C40.0780883,39.1284706 39.8156239,39.2470588 39.5672704,39.3515294 L39.2032068,39.504 L38.7290774,39.6931765 L38.7290774,39.6988235 C33.5785648,41.7882353 28.16841,43.0136471 23.1618295,43.1209412 C22.9783866,43.1265882 22.7921215,43.1265882 22.614323,43.1265882 C14.7403887,43.1322353 8.31706456,39.4785882 1.83729642,35.8785882 C1.61152053,35.76 1.37727804,35.6978824 1.15150215,35.6978824 C0.860815683,35.6978824 0.561662624,35.808 0.344353327,36.0112941 C0.12704403,36.2174118 -0.00277710907,36.5138824 4.50895989e-05,36.816 C-0.00277710907,37.2084706 0.208887791,37.5698824 0.505218651,37.8042353 C6.58705678,43.0870588 13.25309,47.9943529 22.2192152,48 C22.3941915,48 22.57199,47.9943529 22.7497885,47.9915294 C28.453452,47.8644706 34.902176,45.936 39.9087564,42.7905882 L39.9398006,42.7708235 C40.5945507,42.3783529 41.2493008,41.9322353 41.8673623,41.4381176 C42.2511813,41.1529412 42.516468,40.7068235 42.516468,40.2437647 C42.4995348,39.4221176 41.8024517,38.8658824 41.0489247,38.8658824 Z"/></svg><svg class="brand-mark" viewBox="0 0 16 16" fill="currentColor" role="img" aria-label="Oracle"><path d="M.1 8c0 2.761 2.237 5 4.997 5h5.806A4.999 4.999 0 0015.9 8c0-2.761-2.237-5-4.997-5H5.097A4.999 4.999 0 00.1 8zm13.911 0a3.235 3.235 0 01-3.234 3.237h-5.55A3.235 3.235 0 011.991 8a3.235 3.235 0 013.234-3.236h5.551A3.235 3.235 0 0114.011 8z" fill-rule="evenodd" clip-rule="evenodd"/></svg><svg class="brand-mark" viewBox="0 0 24 24" fill="currentColor" role="img" aria-label="Apple"><path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.78 1.18-.19 2.31-.89 3.51-.84 1.54.06 2.77.74 3.69 1.74-3.54 1.84-2.86 6.53.51 7.91-.48 1.13-1.1 2.25-2.79 3.38zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z"/></svg>'+'</div>'
            '</div></section>'
        )

        benefits = (
            '<section id="features-section" class="features-section">'
            '<h2>'+esc(t('Why choose WWKNOW PDF?','为什么选择 WWKNOW PDF？','為什麼選擇 WWKNOW PDF？'))+'</h2><div class="feature-grid">'
        )

        for kind, name, description in (
            ('user',t('No account required','无需注册','無需註冊'),t('Browse every available tool.','浏览所有可用工具。','瀏覽所有可用工具。')),
            ('shield',t('Most tools run locally','多数工具本地处理','多數工具在本機處理'),t('Use the tool processing notice to distinguish local and server conversion.','请根据工具处理提示区分本地与服务器转换。','請依工具處理提示區分本機與伺服器轉換。')),
            ('coin',t('Free online PDF tools','免费在线 PDF 工具','免費線上 PDF 工具'),t('The tools are currently free to use. File and resource limits apply.','目前工具免费使用，但存在文件与资源限制。','目前工具免費使用，但存在檔案與資源限制。')),
            ('organize',t('130 document tools','130 项文档工具','130 項文件工具'),t('Convert PDF, images and office documents.','转换 PDF、图片及办公文档。','轉換 PDF、影像及辦公文件。')),
            ('layers',t('Batch processing','批量处理','批次處理'),t('Review file order and any tool settings.','确认文件顺序及处理设置。','確認檔案順序及處理設定。')),
            ('eye',t('File preview','文件预览','檔案預覽'),t('Process and download the result. Keep the original files.','处理并下载结果，保留原始文件。','處理並下載結果，保留原始檔案。')),
        ):
            benefits += (
                '<article class="feature">'
                '<span class="symbol">'+icon(kind)+'</span>'
                '<div><h3>'+esc(name)+'</h3>'
                '<p>'+esc(description)+'</p></div></article>'
            )

        benefits += '</div></section>'

        doc = doc[:m.start()] + hero + benefits + doc[m.end():]

        doc = doc.replace(
            '<div class="tabs">',
            '<section id="grid-view">'
            '<div id="tools-header" class="tools-header"><h2>'
            +esc(t('All PDF tools','全部 PDF 工具','全部 PDF 工具'))
            +'</h2><div class="tools-intro">'
            +introduction+'</div>'
            +'<div class="catalog-search">'
            '<svg viewBox="0 0 24 24" width="20" height="20" '
            'fill="none" stroke="currentColor" stroke-width="1.8" '
            'aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/>'
            '<path d="m16 16 5 5"/></svg>'
            +search.group(0)
            +'<kbd id="search-shortcut">Ctrl + K</kbd>'
            +settings_button+'</div>'
            +'</div><div class="tabs">',
            1
        )

    elif slug in category_pages:
        doc = doc.replace(
            '<div class="grid">',
            '<section id="grid-view"><div class="grid">',
            1
        )

    if slug in category_pages:
        doc = doc.replace(
            '<div class="grid">',
            '<div class="grid" id="tool-grid">',
            1
        )


        if slug in ("", "tools"):
            import re

            grid = re.search(
                r'<div class="grid" id="tool-grid">(.*?)</div>',
                doc, re.S
            )

            assert grid, "Original catalog missing"

            doc = (
                doc[:grid.start()]
                +render_catalog(grid.group(1),t)
                +doc[grid.end():]
            )

            doc = doc.replace(
                '<main id="app" class="shell">',
                '<main id="app" class="shell catalog-page">',
                1
            )

            if slug == "":
                doc, n = re.subn(
                    r'<div class="tabs">.*?</div>',
                    '', doc, count=1, flags=re.S
                )
                assert n == 1

        panel = (
            '<section id="tool-interface" class="tool-interface" hidden>'
            '<button type="button" id="back-to-grid" '
            'class="control back-to-grid">' +
            icon("back") +
            '<span>' + esc(t("All tools", "全部工具")) +
            '</span></button>'
            '<h2 id="active-tool-title" tabindex="-1"></h2>'
            '<div id="tool-content">'
            '<iframe id="tool-frame" title="PDF tool"></iframe>'
            '</div></section>'
        )

        faq = ''
        if slug == "":
            pairs = faq_pairs(t)


            privacy = (
                '<section id="security-compliance-section" class="privacy-section">'
                '<h2><span class="privacy-lead">'
                +esc(t("Privacy comes first.","重视您的隐私，守护","重視您的隱私，守護"))+' '+icon('shield')+'</span> '
                '<span class="privacy-highlight">'+esc(t("Protect your information","您的信息安全","您的資訊安全"))+'</span></h2>'
                '<p class="privacy-intro">'+esc(t("Most tools work locally; selected conversions use our server. These laws are introduced for information, not as claims of compliance.","多数工具在设备上本地处理，部分转换使用服务器。以下为相关法规介绍，不代表本服务符合全部要求。","多數工具在裝置上本機處理，部分轉換使用伺服器。以下為相關法規介紹，不代表本服務符合全部要求。"))+'</p>'
                '<div class="privacy-grid">'
            )

            for label,graphic,description in (
                ('GDPR','<svg class="privacy-badge" viewBox="0 0 96 96" aria-hidden="true"><circle cx="48" cy="48" r="48" fill="#0756b9"/><g fill="#ffd44a"><circle cx="48" cy="13" r="2.5" transform="rotate(0 48 48)"/><circle cx="48" cy="13" r="2.5" transform="rotate(30 48 48)"/><circle cx="48" cy="13" r="2.5" transform="rotate(60 48 48)"/><circle cx="48" cy="13" r="2.5" transform="rotate(90 48 48)"/><circle cx="48" cy="13" r="2.5" transform="rotate(120 48 48)"/><circle cx="48" cy="13" r="2.5" transform="rotate(150 48 48)"/><circle cx="48" cy="13" r="2.5" transform="rotate(180 48 48)"/><circle cx="48" cy="13" r="2.5" transform="rotate(210 48 48)"/><circle cx="48" cy="13" r="2.5" transform="rotate(240 48 48)"/><circle cx="48" cy="13" r="2.5" transform="rotate(270 48 48)"/><circle cx="48" cy="13" r="2.5" transform="rotate(300 48 48)"/><circle cx="48" cy="13" r="2.5" transform="rotate(330 48 48)"/></g><text x="48" y="53" text-anchor="middle" font-size="15" font-weight="700" fill="#fff">GDPR</text></svg>',t("Protects personal data and privacy in the European Union.","保护欧盟境内个人的数据和隐私。","保護歐盟境內個人的資料與隱私。")),
                ('CCPA','<svg class="privacy-badge" viewBox="0 0 96 96" aria-hidden="true"><circle cx="48" cy="48" r="48" fill="#086b83"/><circle cx="48" cy="48" r="37" fill="#fff"/><path d="M48 17l14 6v12c0 10-9 16-14 19-5-3-14-9-14-19V23z" fill="#0a8790"/><text x="48" y="70" text-anchor="middle" font-size="15" font-weight="700" fill="#086b83">CCPA</text></svg>',t("Provides California residents with rights concerning their personal information.","赋予加州居民有关个人信息的权利。","賦予加州居民有關個人資訊的權利。")),
                ('HIPAA','<svg class="privacy-badge" viewBox="0 0 96 96" aria-hidden="true"><circle cx="48" cy="48" r="48" fill="#435ca6"/><path d="M48 14v39M35 25h26M38 20l10-6 10 6M35 38c5 7 21 7 26 0" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/><text x="48" y="70" text-anchor="middle" font-size="15" font-weight="700" fill="#fff">HIPAA</text></svg>',t("Sets safeguards for protected health information in the United States.","规定美国受保护健康信息的保障措施。","規定美國受保護健康資訊的保障措施。")),

            ):
                privacy += (
                    '<article>'+graphic+'<h3>'+label+'</h3>'
                    '<p>'+esc(description)+'</p></article>'
                )
            privacy += '</div></section>'

            faq = privacy + (
                '<section class="home-faq"><h2>'
                +esc(t('PDF tools FAQ','PDF 工具常见问题','PDF 工具常見問題'))
                +'</h2>'
                +''.join(
                    '<details><summary>'+esc(q)+icon('chevron')+'</summary>'
                    '<p>'+esc(a)+'</p></details>'
                    for q,a in pairs
                )
                +'</section>'
            )

        doc = doc.replace(
            '</main><footer>',
            faq + '</section>' + panel + '</main><footer>',
            1
        )

    settings = (
        '<div id="shortcuts-modal" class="dialog-backdrop" hidden>'
        '<section class="settings-dialog" role="dialog" '
        'aria-modal="true" aria-labelledby="settings-title">'
        '<div class="dialog-head">'
        '<h2 id="settings-title">Settings</h2>'
        '<button type="button" id="close-shortcuts-modal" '
        'class="control icon-button" aria-label="Close">' +
        icon("close") + '</button></div>'
        '<div class="settings-fields">'
        '<label><input type="checkbox" id="full-width-toggle">'
        '<span data-shell-label="wide">Full width mode</span></label>'
        '<label><input type="checkbox" id="compact-mode-toggle">'
        '<span data-shell-label="compact">Compact mode</span></label>'
        '<p class="hint" data-shell-label="shortcut">'
        'Ctrl / ⌘ + K: Search · Esc: Back</p>'
        '</div></section></div>'
    )

    doc = doc.replace(
        '</body></html>',
        settings +
        '<script type="module" src="' + base +
        '/legacy-shell.mjs"></script></body></html>',
        1
    )

    return doc
