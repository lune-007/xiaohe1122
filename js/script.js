document.addEventListener('DOMContentLoaded', function() {
    // ========== 元素获取 ==========
    const photoArea = document.getElementById('photoArea');
    const photoUpload = document.getElementById('photoUpload');
    const photoPlaceholder = document.getElementById('photoPlaceholder');
    const photoImg = document.getElementById('photoImg');
    const deletePhotoBtn = document.getElementById('deletePhotoBtn');
    const diaryDate = document.getElementById('diaryDate');
    const diaryTitle = document.getElementById('diaryTitle');
    const diaryText = document.getElementById('diaryText');
    const stickersLayer = document.getElementById('stickersLayer');
    const stickerItems = document.querySelectorAll('.sticker-item');
    const moodBtns = document.querySelectorAll('.mood-btn');
    const prevPageBtn = document.getElementById('prevPage');
    const nextPageBtn = document.getElementById('nextPage');
    const addPageBtn = document.getElementById('addPage');
    const delPageBtn = document.getElementById('delPage');
    const undoBtn = document.getElementById('undoBtn');
    const pageNumEl = document.getElementById('pageNum');
    const totalNumEl = document.getElementById('totalNum');
    const book = document.getElementById('book');
    const rightPage = document.getElementById('rightPage');

    // ========== 数据初始化 ==========
    let pages = JSON.parse(localStorage.getItem('diaryPages')) || [];
    let currentPageIndex = 0;
    let isAnimating = false;
    
    // 撤销历史栈（最多保存20步）
    const MAX_HISTORY = 20;
    let historyStack = [];

    // 默认第一页
    if (pages.length === 0) {
        pages.push(createEmptyPage());
        savePages();
    }

    function createEmptyPage() {
        const today = new Date().toISOString().split('T')[0];
        return {
            date: today,
            title: '',
            content: '',
            photo: '',
            mood: '',
            stickers: []
        };
    }

    // ========== 撤销功能核心 ==========
    // 保存当前状态到历史栈
    function saveHistory() {
        const state = {
            pages: JSON.parse(JSON.stringify(pages)),
            currentIndex: currentPageIndex
        };
        historyStack.push(state);
        if (historyStack.length > MAX_HISTORY) {
            historyStack.shift();
        }
    }

    // 执行撤销
    function undo() {
        if (historyStack.length === 0) {
            alert('没有可撤销的操作啦~');
            return;
        }
        const prevState = historyStack.pop();
        pages = prevState.pages;
        currentPageIndex = prevState.currentIndex;
        renderCurrentPage();
        savePages();
    }

    undoBtn.addEventListener('click', undo);

    // ========== 照片上传与删除 ==========
    photoArea.addEventListener('click', (e) => {
        // 点击删除按钮不触发上传
        if (e.target.id === 'deletePhotoBtn') return;
        photoUpload.click();
    });

    photoUpload.addEventListener('change', function(e) {
        const file = e.target.files[0];
        if (!file) return;
        
        const reader = new FileReader();
        reader.onload = function(e) {
            saveHistory(); // 操作前保存历史
            const photoData = e.target.result;
            pages[currentPageIndex].photo = photoData;
            renderPhoto(photoData);
            savePages();
        };
        reader.readAsDataURL(file);
    });

    // 删除照片
    deletePhotoBtn.addEventListener('click', function(e) {
        e.stopPropagation();
        if (!confirm('确定删除这张照片吗？')) return;
        saveHistory(); // 操作前保存历史
        pages[currentPageIndex].photo = '';
        renderPhoto('');
        savePages();
    });

    function renderPhoto(photoData) {
        if (photoData) {
            photoArea.classList.add('has-photo');
            photoImg.src = photoData;
            photoImg.style.display = 'block';
            photoPlaceholder.style.display = 'none';
            deletePhotoBtn.style.display = 'block';
        } else {
            photoArea.classList.remove('has-photo');
            photoImg.style.display = 'none';
            photoImg.src = '';
            photoPlaceholder.style.display = 'block';
            deletePhotoBtn.style.display = 'none';
        }
    }

    // ========== 贴纸拖拽 ==========
    stickerItems.forEach(item => {
        item.addEventListener('dragstart', function(e) {
            e.dataTransfer.setData('sticker', this.textContent);
        });
    });
    
    rightPage.addEventListener('dragover', function(e) {
        e.preventDefault();
    });

    rightPage.addEventListener('drop', function(e) {
        e.preventDefault();
        const stickerEmoji = e.dataTransfer.getData('sticker');
        if (!stickerEmoji) return;
        
        const rect = rightPage.getBoundingClientRect();
        const x = e.clientX - rect.left - 20;
        const y = e.clientY - rect.top - 20;
        
        saveHistory(); // 操作前保存历史
        const stickerData = { emoji: stickerEmoji, x: x, y: y };
        pages[currentPageIndex].stickers.push(stickerData);
        renderStickers();
        savePages();
    });

    function renderStickers() {
        stickersLayer.innerHTML = '';
        const stickers = pages[currentPageIndex].stickers;
        
        stickers.forEach((sticker, index) => {
            const el = document.createElement('div');
            el.className = 'sticker-on-page';
            el.innerHTML = `${sticker.emoji}<span class="sticker-del">×</span>`;
            el.style.left = sticker.x + 'px';
            el.style.top = sticker.y + 'px';
            
            // 删除按钮
            const delBtn = el.querySelector('.sticker-del');
            delBtn.addEventListener('click', function(e) {
                e.stopPropagation();
                saveHistory(); // 操作前保存历史
                pages[currentPageIndex].stickers.splice(index, 1);
                renderStickers();
                savePages();
            });

            // 拖拽移动贴纸
            let isDragging = false;
            let offsetX, offsetY;
            
            el.addEventListener('mousedown', function(e) {
                if (e.target.classList.contains('sticker-del')) return;
                isDragging = true;
                offsetX = e.clientX - sticker.x;
                offsetY = e.clientY - sticker.y;
                e.preventDefault();
                e.stopPropagation();
            });
            
            document.addEventListener('mousemove', function(e) {
                if (!isDragging) return;
                const rect = rightPage.getBoundingClientRect();
                let newX = e.clientX - offsetX;
                let newY = e.clientY - offsetY;
                
                newX = Math.max(0, Math.min(newX, rect.width - 40));
                newY = Math.max(0, Math.min(newY, rect.height - 40));
                
                el.style.left = newX + 'px';
                el.style.top = newY + 'px';
                sticker.x = newX;
                sticker.y = newY;
            });
            
            document.addEventListener('mouseup', function() {
                if (isDragging) {
                    isDragging = false;
                    savePages();
                }
            });
            
            // 双击删除贴纸（保留）
            el.addEventListener('dblclick', function(e) {
                e.stopPropagation();
                saveHistory();
                pages[currentPageIndex].stickers.splice(index, 1);
                renderStickers();
                savePages();
            });
            
            stickersLayer.appendChild(el);
        });
    }

    // ========== 心情选择 ==========
    moodBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            moodBtns.forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            pages[currentPageIndex].mood = this.dataset.mood;
            savePages();
        });
    });

    // ========== 文字编辑自动保存 ==========
    diaryDate.addEventListener('change', function() {
        pages[currentPageIndex].date = this.value;
        savePages();
    });

    diaryTitle.addEventListener('input', function() {
        pages[currentPageIndex].title = this.value;
        savePages();
    });

    diaryText.addEventListener('input', function() {
        pages[currentPageIndex].content = this.innerHTML;
        savePages();
    });

    // ========== 翻页功能 ==========
    function renderCurrentPage() {
        const page = pages[currentPageIndex];
        diaryDate.value = page.date;
        diaryTitle.value = page.title;
        diaryText.innerHTML = page.content;
        renderPhoto(page.photo);
        renderStickers();
        pageNumEl.textContent = currentPageIndex + 1;
        totalNumEl.textContent = pages.length;
        
        // 渲染心情
        moodBtns.forEach(btn => {
            btn.classList.toggle('active', btn.dataset.mood === page.mood);
        });
    }

    function turnPage(direction) {
        if (isAnimating) return;
        
        if (direction === 'next' && currentPageIndex >= pages.length - 1) return;
        if (direction === 'prev' && currentPageIndex <= 0) return;
        
        isAnimating = true;
        book.classList.add('page-turning');
        
        setTimeout(() => {
            if (direction === 'next') currentPageIndex++;
            if (direction === 'prev') currentPageIndex--;
            renderCurrentPage();
        }, 300);
        
        setTimeout(() => {
            book.classList.remove('page-turning');
            isAnimating = false;
        }, 600);
    }

    function addNewPage() {
        if (isAnimating) return;
        saveHistory(); // 新建页也可撤销
        isAnimating = true;
        book.classList.add('page-turning');
        
        setTimeout(() => {
            pages.push(createEmptyPage());
            currentPageIndex = pages.length - 1;
            renderCurrentPage();
            savePages();
        }, 300);
        
        setTimeout(() => {
            book.classList.remove('page-turning');
            isAnimating = false;
            diaryTitle.focus();
        }, 600);
    }

    function deleteCurrentPage() {
        if (pages.length <= 1) {
            alert('至少要保留一页哦~');
            return;
        }
        if (!confirm('确定要删除这一页吗？')) return;
        
        saveHistory(); // 删除前保存历史，可撤销
        pages.splice(currentPageIndex, 1);
        if (currentPageIndex >= pages.length) {
            currentPageIndex = pages.length - 1;
        }
        renderCurrentPage();
        savePages();
    }

    prevPageBtn.addEventListener('click', () => turnPage('prev'));
    nextPageBtn.addEventListener('click', () => turnPage('next'));
    addPageBtn.addEventListener('click', addNewPage);
    delPageBtn.addEventListener('click', deleteCurrentPage);

    // ========== 本地存储 ==========
    function savePages() {
        localStorage.setItem('diaryPages', JSON.stringify(pages));
    }

    // ========== 初始化 ==========
    renderCurrentPage();
});