(function(){
  function headers(){
    var h={'Content-Type':'application/json'};
    var token=abp.security.antiForgery.getToken();
    if(token){ h[abp.security.antiForgery.tokenHeaderName]=token; }
    if(abp.session && abp.session.tenantId){ h['Abp.TenantId']=abp.session.tenantId; }
    return h;
  }

  function post(u,d){
    return fetch(abp.appPath+u,{method:'POST',headers:headers(),body:JSON.stringify(d||{})})
      .then(r=>{
        if(!r.ok) return r.text().then(txt=>{ 
          try{ return Promise.reject(JSON.parse(txt)); } 
          catch(e){ return Promise.reject({error:{message:txt}}); }
        });
        return r.json();
      });
  }

  function get(u, params){
    const queryString = params ? '?' + new URLSearchParams(params).toString() : '';
    return fetch(abp.appPath+u+queryString,{method:'GET',headers:headers()})
      .then(r=>{
        if(!r.ok) return r.text().then(txt=>{ 
          try{ return Promise.reject(JSON.parse(txt)); } 
          catch(e){ return Promise.reject({error:{message:txt}}); }
        });
        return r.json();
      });
  }

  function put(u,d){
    return fetch(abp.appPath+u,{method:'PUT',headers:headers(),body:JSON.stringify(d||{})})
      .then(r=>{
        if(!r.ok) return r.text().then(txt=>{ 
          try{ return Promise.reject(JSON.parse(txt)); } 
          catch(e){ return Promise.reject({error:{message:txt}}); }
        });
        if(r.status === 204 || r.status === 200){
          return r.text().then(txt=>txt ? JSON.parse(txt) : {});
        }
        return r.json();
      });
  }

  function del(u,d){
    return fetch(abp.appPath+u,{method:'DELETE',headers:headers(),body:JSON.stringify(d||{})})
      .then(r=>{
        if(!r.ok) return r.text().then(txt=>{ 
          try{ return Promise.reject(JSON.parse(txt)); } 
          catch(e){ return Promise.reject({error:{message:txt}}); }
        });
        if(r.status === 204 || r.status === 200){
          return r.text().then(txt=>txt ? JSON.parse(txt) : {});
        }
        return r.json();
      });
  }

  var selectedDestinationId = null;
  var customers = [];
  var products = [];
  var customerProducts = {}; // customerId -> products array
  var calculatedProducts = []; // Hesaplanan ürün listesi (yazdırma için)

  function normalizeQuantity(value){
    var num = parseInt(value, 10);
    return isNaN(num) ? 0 : num;
  }

  function loadDestinations(){
    return get('api/services/app/Destination/GetList', {skipCount:0, maxResultCount:200})
      .then(r=>{
        var items=r.result.items||r.result||[];
        var sel=document.getElementById('DestinationSelect');
        if(!sel) return;
        sel.innerHTML='<option value="">Seçiniz</option>';
        items.forEach(d=>{
          var o=document.createElement('option');
          o.value=d.id;
          o.textContent=d.name;
          sel.appendChild(o);
        });
        var saved = localStorage.getItem('selectedDestinationId');
        if(saved){ sel.value=saved; selectedDestinationId=saved; loadCustomers(); }
      })
      .catch(e=>{ console.error('Load destinations error:', e); });
  }

  function loadProducts(){
    return get('api/services/app/Product/GetList', {skipCount:0, maxResultCount:200})
      .then(r=>{
        var items=r.result.items||r.result||[];
        products=items;
        var sel=document.getElementById('AddProductSelect');
        if(!sel) return;
        sel.innerHTML='<option value="">Seçiniz</option>';
        items.forEach(p=>{
          var o=document.createElement('option');
          o.value=p.id;
          o.textContent=p.name;
          sel.appendChild(o);
        });
      })
      .catch(e=>{ console.error('Load products error:', e); });
  }

  function loadCustomers(){
    if(!selectedDestinationId) {
      document.getElementById('CustomersContainer').innerHTML='';
      return;
    }
    // CustomerDestination tablosunu kullan
    get('api/services/app/CustomerDestination/GetByDestinationId', {id: selectedDestinationId})
      .then(r=>{
        console.log('GetByDestinationId response:', r);
        var items = [];
        if(r && r.result){
          if(r.result.items && Array.isArray(r.result.items)){
            items = r.result.items;
          } else if(Array.isArray(r.result)){
            items = r.result;
          }
        } else if(Array.isArray(r)){
          items = r;
        }
        // CustomerDestination'dan Customer'a dönüştür
        customers = items.map(cd => ({
          id: cd.customerId,
          name: cd.customerName || '',
          surName: cd.customerSurName || '',
          listId: cd.destinationId
        }));
        renderCustomers(); // renderCustomers içinde ürünler yüklenecek
      })
      .catch(e=>{ console.error('Load customers error:', e); });
  }

  function loadCustomerProducts(customerId){
    var grid=document.getElementById('products-grid-'+customerId);
    if(grid) grid.innerHTML='<div class="col-12"><p class="text-muted">Yükleniyor...</p></div>';
    
    // EntityDto<Guid> alan metodlar genellikle GET endpoint'idir
    return get('api/services/app/CustomerProduct/GetByCustomerId', {id: customerId})
      .then(r=>{
        console.log('GetByCustomerId response:', r);
        var items = [];
        // ListResultDto yapısı: { result: { items: [...] } }
        if(r && r.result){
          if(r.result.items && Array.isArray(r.result.items)){
            items = r.result.items;
          } else if(Array.isArray(r.result)){
            items = r.result;
          }
        } else if(Array.isArray(r)){
          items = r;
        }
        console.log('Parsed items:', items);
        customerProducts[customerId]=items;
        updateCustomerProducts(customerId);
        return items;
      })
      .catch(e=>{ 
        console.error('Load customer products error:', e);
        var grid=document.getElementById('products-grid-'+customerId);
        if(grid) grid.innerHTML='<div class="col-12"><p class="text-danger">Ürünler yüklenirken hata oluştu: '+(e.error?.message||e.message||'Bilinmeyen hata')+'</p></div>';
        return [];
      });
  }

  function renderCustomers(){
    var container=document.getElementById('CustomersContainer');
    if(!container) return;
    container.innerHTML='';
    
    // Hesapla butonunu göster/gizle
    var calcButtonsContainer = document.getElementById('CalculationButtonsContainer');
    if(calcButtonsContainer){
      calcButtonsContainer.style.display = customers.length > 0 ? 'block' : 'none';
    }
    
    if(customers.length === 0){
      container.innerHTML='<div class="col-12"><p class="text-muted">Henüz müşteri eklenmemiş.</p></div>';
      return;
    }
    
    customers.forEach(c=>{
      var customerCard=document.createElement('div');
      customerCard.className='card mb-3';
      customerCard.id='customer-'+c.id;
      
      // Card Header
      var cardHeader=document.createElement('div');
      cardHeader.className='card-header d-flex align-items-center';
      var customerName=(c.name||'')+' '+(c.surName||'');
      cardHeader.innerHTML='<h5 class="mb-0 fw-bold flex-grow-1">'+customerName+'</h5><div class="d-flex gap-2"><button class="btn btn-sm btn-warning" onclick="addProductToCustomer(\''+c.id+'\')" style="display: inline-block; visibility: visible;">Ürün Ekle</button><button class="btn btn-sm btn-danger" onclick="deleteCustomer(\''+c.id+'\')" style="display: inline-block; visibility: visible;">Listeden Sil</button></div>';
      
      // Card Body - Products
      var cardBody=document.createElement('div');
      cardBody.className='card-body';
      cardBody.id='products-'+c.id;
      cardBody.style.maxHeight='500px';
      cardBody.style.overflowY='auto';
      var gridDiv=document.createElement('div');
      gridDiv.className='row';
      gridDiv.style.margin='0';
      gridDiv.style.gap='2px';
      gridDiv.id='products-grid-'+c.id;
      gridDiv.innerHTML='<div class="col-12"><p class="text-muted mb-0" style="font-size:0.75rem; padding:2px">Yükleniyor...</p></div>';
      cardBody.appendChild(gridDiv);
      
      customerCard.appendChild(cardHeader);
      customerCard.appendChild(cardBody);
      container.appendChild(customerCard);
      
      // Ürünleri hemen yükle
      loadCustomerProducts(c.id);
    });
  }

  function updateCustomerProducts(customerId){
    var grid=document.getElementById('products-grid-'+customerId);
    if(!grid) return;
    var items=customerProducts[customerId]||[];
    grid.innerHTML='';
    if(items.length===0){
      grid.innerHTML='<div class="col-12"><p class="text-muted mb-0" style="font-size:0.75rem; padding:2px">Henüz ürün eklenmemiş</p></div>';
      return;
    }
    items.forEach(cp=>{
      var col=document.createElement('div');
      col.className='col-xl-1 col-lg-2 col-md-3 col-sm-4 col-4';
      col.id='product-'+cp.id;
      col.style.padding='1px';
      
      var card=document.createElement('div');
      card.className='card border';
      card.style.fontSize='0.7rem';
      card.style.margin='0';
      card.style.borderWidth='1px';
      card.style.borderRadius='3px';
      
      var cardBody=document.createElement('div');
      cardBody.className='card-body';
      cardBody.style.padding='3px 4px';
      cardBody.style.minHeight='auto';
      
      var productName=document.createElement('div');
      productName.className='mb-1';
      productName.style.fontSize='0.7rem';
      productName.style.fontWeight='600';
      productName.style.lineHeight='1.1';
      productName.style.marginBottom='1px';
      productName.style.whiteSpace='nowrap';
      productName.style.overflow='hidden';
      productName.style.textOverflow='ellipsis';
      productName.innerHTML=(cp.productName||'');
      
      var controlsDiv=document.createElement('div');
      controlsDiv.className='d-flex align-items-center';
      controlsDiv.style.gap='1px';
      controlsDiv.style.flexWrap='nowrap';
      
      // Quantity input
      var qtyInput=document.createElement('input');
      qtyInput.type='number';
      qtyInput.className='form-control form-control-sm';
      qtyInput.style.width='35px';
      qtyInput.style.height='22px';
      qtyInput.style.fontSize='0.65rem';
      qtyInput.style.padding='0 2px';
      qtyInput.style.lineHeight='1';
      qtyInput.style.margin='0';
      qtyInput.style.border='1px solid #ced4da';
      var initialQty = normalizeQuantity(cp.quantity);
      qtyInput.value=initialQty;
      qtyInput.min='0';
      qtyInput.setAttribute('data-original-quantity', initialQty);
      qtyInput.setAttribute('data-product-id', cp.id);
      
      // Unit select
      var unitSelect=document.createElement('select');
      unitSelect.className='form-control form-control-sm';
      unitSelect.style.width='50px';
      unitSelect.style.height='22px';
      unitSelect.style.fontSize='0.65rem';
      unitSelect.style.padding='0 2px';
      unitSelect.style.lineHeight='1';
      unitSelect.style.margin='0';
      unitSelect.style.border='1px solid #ced4da';
      var originalUnit = (cp.unit || 'adet').trim().toLowerCase();
      // Normalize original unit
      if(!['adet','kg','kasa'].includes(originalUnit)){
        originalUnit = 'adet';
      }
      unitSelect.setAttribute('data-original-unit', originalUnit);
      unitSelect.setAttribute('data-product-id', cp.id);
      ['adet','kg','kasa'].forEach(u=>{
        var opt=document.createElement('option');
        opt.value=u;
        opt.textContent=u;
        if(u===originalUnit) opt.selected=true;
        unitSelect.appendChild(opt);
      });
      unitSelect.classList.add('d-none');
      
      // Update button (hidden by default)
      var updateBtn=document.createElement('button');
      updateBtn.className='btn btn-sm btn-success';
      updateBtn.style.width='22px';
      updateBtn.style.height='22px';
      updateBtn.style.padding='0';
      updateBtn.style.fontSize='0.6rem';
      updateBtn.style.lineHeight='1';
      updateBtn.style.minWidth='22px';
      updateBtn.style.border='none';
      updateBtn.innerHTML='✓';
      updateBtn.style.display='none';
      updateBtn.setAttribute('data-product-id', cp.id);
      updateBtn.setAttribute('data-customer-id', customerId);
      updateBtn.title='Güncelle';
      
      // Delete button
      var deleteBtn=document.createElement('button');
      deleteBtn.className='btn btn-sm';
      deleteBtn.style.width='22px';
      deleteBtn.style.height='22px';
      deleteBtn.style.padding='0';
      deleteBtn.style.fontSize='0.6rem';
      deleteBtn.style.lineHeight='1';
      deleteBtn.style.minWidth='22px';
      deleteBtn.style.border='none';
      deleteBtn.style.display='inline-block';
      deleteBtn.style.visibility='visible';
      deleteBtn.innerHTML='<i class="fas fa-trash-alt" style="font-size: 12px;"></i>';
      deleteBtn.title='Sil';
      deleteBtn.onclick=function(){ deleteCustomerProduct(cp.id, customerId); };
      
      controlsDiv.appendChild(qtyInput);
      controlsDiv.appendChild(unitSelect);
      controlsDiv.appendChild(updateBtn);
      controlsDiv.appendChild(deleteBtn);
      
      // Change detection
      function checkChanges(){
        var originalQty=normalizeQuantity(qtyInput.getAttribute('data-original-quantity'));
        var originalUnit=unitSelect.getAttribute('data-original-unit')||'adet';
        var currentQty=normalizeQuantity(qtyInput.value);
        var currentUnit=unitSelect.value||'adet';
        
        // Normalize values for comparison
        var origQty = normalizeQuantity(originalQty);
        var currQty = normalizeQuantity(currentQty);
        var origUnitStr = String(originalUnit).trim().toLowerCase();
        var currUnitStr = String(currentUnit).trim().toLowerCase();
        
        // Check if values changed
        var hasChanged = (currQty !== origQty) || (currUnitStr !== origUnitStr);
        
        if(hasChanged){
          updateBtn.style.display='inline-block';
        } else {
          updateBtn.style.display='none';
        }
      }
      
      // Event listeners
      qtyInput.addEventListener('focus', function(){
        // Tıklandığında 0 ise sil
        if(this.value === '0' || this.value === 0){
          this.value = '';
        }
        // Tüm metni seç
        this.select();
      });
      
      qtyInput.addEventListener('blur', function(){
        // Boşsa 0 yaz
        if(this.value === '' || isNaN(this.value)){
          this.value = '0';
        }
        checkChanges();
      });
      
      qtyInput.addEventListener('input', function(){
        setTimeout(checkChanges, 0);
      });
      qtyInput.addEventListener('change', checkChanges);
      unitSelect.addEventListener('change', function(){
        setTimeout(checkChanges, 0);
      });
      
      // Update button click
      updateBtn.addEventListener('click', function(){
        var productId=this.getAttribute('data-product-id');
        var custId=this.getAttribute('data-customer-id');
        // Boşsa 0 yap, yoksa sayıya çevir
        var qtyValue = qtyInput.value.trim();
        var qty = (qtyValue === '' || isNaN(qtyValue)) ? 0 : normalizeQuantity(qtyValue);
        var unit=unitSelect.value;
        
        updateBtn.disabled=true;
        put('api/services/app/CustomerProduct/Update', {
          id: productId,
          quantity: qty,
          unit: unit
        })
          .then(function(){
            // Original değerleri güncelle
            var normalizedUnit = String(unit).trim().toLowerCase();
            qtyInput.setAttribute('data-original-quantity', qty);
            unitSelect.setAttribute('data-original-unit', normalizedUnit);
            // Update butonunu gizle
            updateBtn.style.display='none';
            abp.message.success('Ürün güncellendi');
            // Refresh products to get updated values
            loadCustomerProducts(custId);
          })
          .catch(function(e){
            console.error('Update product error:', e);
            abp.message.error(e.error?.message || e.message || 'Ürün güncellenemedi');
          })
          .finally(function(){
            updateBtn.disabled=false;
          });
      });
      
      cardBody.appendChild(productName);
      cardBody.appendChild(controlsDiv);
      card.appendChild(cardBody);
      col.appendChild(card);
      grid.appendChild(col);
    });
  }

  function renderProductsCheckboxList(customerId, searchTerm){
    var container=document.getElementById('ProductsCheckboxList');
    if(!container) return;
    container.innerHTML='';
    
    if(products.length === 0){
      container.innerHTML='<div class="col-12"><p class="text-muted">Ürün bulunamadı</p></div>';
      return;
    }
    
    // Müşterinin mevcut ürünlerini al (tekrar eklememek için)
    var existingProducts = customerProducts[customerId] || [];
    var existingProductIds = existingProducts.map(p => p.productId);
    
    // Ürünleri filtrele
    var filteredProducts = products;
    
    // Arama yapılmışsa: tüm arama sonuçlarını göster
    if(searchTerm && searchTerm.length >= 2){
      var searchLower = searchTerm.toLowerCase().trim();
      filteredProducts = products.filter(p => {
        var name = (p.name || '').toLowerCase();
        return name.includes(searchLower);
      });
    } else {
      // Arama yoksa: sadece favori ürünleri göster
      filteredProducts = products.filter(p => p.isFavorite === true);
    }
    
    // Ürünleri alfabetik sırala
    var sortedProducts = [...filteredProducts].sort((a, b) => {
      var nameA = (a.name || '').toLowerCase();
      var nameB = (b.name || '').toLowerCase();
      return nameA.localeCompare(nameB);
    });
    
    // Maksimum 21 ürün göster
    if(sortedProducts.length > 21){
      sortedProducts = sortedProducts.slice(0, 21);
    }
    
    if(sortedProducts.length === 0){
      if(searchTerm && searchTerm.length >= 2){
        container.innerHTML='<div class="col-12"><p class="text-muted">Arama sonucu bulunamadı</p></div>';
      } else {
        container.innerHTML='<div class="col-12"><p class="text-muted">Favori ürün bulunamadı. Arama yaparak ürün arayabilirsiniz.</p></div>';
      }
      return;
    }
    
    sortedProducts.forEach(product => {
      var isAlreadyAdded = existingProductIds.includes(product.id);
      
      var col = document.createElement('div');
      col.className = 'col-md-6 col-lg-4 mb-2';
      
      var itemDiv = document.createElement('div');
      itemDiv.className = 'd-flex align-items-center';
      itemDiv.style.padding = '6px 8px';
      itemDiv.style.border = '1px solid #dee2e6';
      itemDiv.style.borderRadius = '4px';
      itemDiv.style.minHeight = '40px';
      if(isAlreadyAdded) {
        itemDiv.style.opacity = '0.6';
        itemDiv.style.backgroundColor = '#f8f9fa';
      }
      
      // Checkbox
      var checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.className = 'form-check-input product-checkbox';
      checkbox.value = product.id;
      checkbox.id = 'product-' + product.id;
      checkbox.style.marginTop = '0';
      checkbox.style.marginRight = '8px';
      checkbox.style.cursor = isAlreadyAdded ? 'not-allowed' : 'pointer';
      checkbox.disabled = isAlreadyAdded;
      if(isAlreadyAdded) {
        checkbox.title = 'Bu ürün zaten ekli';
      }
      
      // Product name label
      var label = document.createElement('label');
      label.htmlFor = 'product-' + product.id;
      label.className = 'form-check-label';
      label.style.margin = '0';
      label.style.flexGrow = '1';
      label.style.cursor = isAlreadyAdded ? 'not-allowed' : 'pointer';
      label.style.fontSize = '0.9rem';
      label.textContent = product.name || '';
      
      // Quantity ve Unit container (sadece checkbox seçiliyse görünür)
      var qtyUnitDiv = document.createElement('div');
      qtyUnitDiv.className = 'd-flex align-items-center gap-1';
      qtyUnitDiv.style.display = 'none';
      qtyUnitDiv.style.marginLeft = '8px';
      
      // Quantity input
      var qtyInput = document.createElement('input');
      qtyInput.type = 'number';
      qtyInput.className = 'form-control form-control-sm product-qty';
      qtyInput.setAttribute('data-product-id', product.id);
      qtyInput.value = '0';
      qtyInput.min = '0';
      qtyInput.style.width = '50px';
      qtyInput.style.padding = '2px 4px';
      qtyInput.style.fontSize = '0.85rem';
      qtyInput.disabled = isAlreadyAdded;
      
      // Unit select
      var unitSelect = document.createElement('select');
      unitSelect.className = 'form-control form-control-sm product-unit';
      unitSelect.setAttribute('data-product-id', product.id);
      unitSelect.style.width = '70px';
      unitSelect.style.padding = '2px 4px';
      unitSelect.style.fontSize = '0.85rem';
      unitSelect.disabled = isAlreadyAdded;
      unitSelect.classList.add('d-none');
      ['adet','kg','kasa'].forEach(u => {
        var opt = document.createElement('option');
        opt.value = u;
        opt.textContent = u;
        if(u === 'adet') opt.selected = true;
        unitSelect.appendChild(opt);
      });
      
      qtyUnitDiv.appendChild(qtyInput);
      qtyUnitDiv.appendChild(unitSelect);
      
      // Quantity input event listeners
      qtyInput.addEventListener('focus', function(){
        // Tıklandığında 0 ise sil
        if(this.value === '0' || this.value === 0){
          this.value = '';
        }
        // Tüm metni seç
        this.select();
      });
      
      qtyInput.addEventListener('blur', function(){
        // Boşsa 0 yaz
        if(this.value === '' || isNaN(this.value)){
          this.value = '0';
        }
      });
      
      // Checkbox değiştiğinde quantity ve unit'i göster/gizle
      checkbox.addEventListener('change', function(){
        if(this.checked && !isAlreadyAdded){
          qtyUnitDiv.style.display = 'flex';
        } else {
          qtyUnitDiv.style.display = 'none';
        }
      });
      
      itemDiv.appendChild(checkbox);
      itemDiv.appendChild(label);
      itemDiv.appendChild(qtyUnitDiv);
      col.appendChild(itemDiv);
      container.appendChild(col);
    });
  }

  window.addProductToCustomer=function(customerId){
    document.getElementById('AddProductCustomerId').value=customerId;
    document.getElementById('ProductSearchInput').value = ''; // Arama inputunu temizle
    
    // Önce müşterinin mevcut ürünlerini yükle, sonra modalı aç
    loadCustomerProducts(customerId).then(function(){
      // Checkbox listesini render et
      renderProductsCheckboxList(customerId, '');
      new bootstrap.Modal(document.getElementById('AddProductModal')).show();
    }).catch(function(e){
      // Hata olsa bile modalı aç
      renderProductsCheckboxList(customerId, '');
      new bootstrap.Modal(document.getElementById('AddProductModal')).show();
    });
  };

  window.deleteCustomer=function(customerId){
    abp.message.confirm('Bu müşteriyi listeden kaldırmak istediğinizden emin misiniz?', 'Onay', function(isConfirmed){
      if(!isConfirmed) return;
      // CustomerDestination kaydını bul ve sil
      var customerDest = customers.find(c=>c.id===customerId);
      if(!customerDest){
        abp.message.error('Müşteri bulunamadı');
        return;
      }
      // CustomerDestination tablosundan kaydı bul
      get('api/services/app/CustomerDestination/GetByDestinationId', {id: selectedDestinationId})
        .then(r=>{
          var items = [];
          if(r && r.result){
            if(r.result.items && Array.isArray(r.result.items)){
              items = r.result.items;
            } else if(Array.isArray(r.result)){
              items = r.result;
            }
          } else if(Array.isArray(r)){
            items = r;
          }
          var cd = items.find(x => x.customerId === customerId);
          if(!cd){
            abp.message.error('İlişki bulunamadı');
            return;
          }
          // CustomerDestination kaydını sil
          abp.services.app.customerDestination.delete({id: cd.id})
            .then(function(){
              loadCustomers();
              abp.message.success('Müşteri listeden kaldırıldı');
            })
            .catch(function(e){
              console.error('Remove customer from list error:', e);
              var errorMsg = e.error?.message || e.message || 'Müşteri listeden kaldırılamadı';
              abp.message.error(errorMsg);
            });
        })
        .catch(function(e){
          console.error('Load customer destinations error:', e);
          abp.message.error('Müşteri listeden kaldırılamadı');
        });
    });
  };

  window.deleteCustomerProduct=function(customerProductId, customerId){
    abp.message.confirm('Bu ürünü müşteriden silmek istediğinizden emin misiniz?', 'Onay', function(isConfirmed){
      if(!isConfirmed) return;
      abp.services.app.customerProduct.delete({id: customerProductId})
        .then(function(){
          loadCustomerProducts(customerId);
          abp.message.success('Ürün silindi');
        })
        .catch(function(e){
          console.error('Delete product error:', e);
          abp.message.error(e.error?.message || e.message || 'Ürün silinemedi');
        });
    });
  };

  function wire(){
    var destSelect=document.getElementById('DestinationSelect');
    if(destSelect){
      destSelect.addEventListener('change', function(){
        selectedDestinationId=this.value||null;
        localStorage.setItem('selectedDestinationId', selectedDestinationId||'');
        loadCustomers();
      });
    }

    var addPersonBtn=document.getElementById('AddPersonBtn');
    if(addPersonBtn){
      addPersonBtn.addEventListener('click', function(){
        if(!selectedDestinationId){
          abp.message.warn('Lütfen önce bir destinasyon seçin');
          return;
        }
        // Mevcut müşterileri yükle (seçili destinasyona bağlı olmayanlar)
        var customerSearchInput = document.getElementById('CustomerSearchInput');
        if(customerSearchInput){
          customerSearchInput.value = ''; // Arama inputunu temizle
        }
        loadAllCustomersForSelection();
        new bootstrap.Modal(document.getElementById('AddCustomerModal')).show();
      });
    }

    var clearDestinationBtn=document.getElementById('ClearDestinationBtn');
    if(clearDestinationBtn){
      clearDestinationBtn.addEventListener('click', function(){
        if(!selectedDestinationId){
          abp.message.warn('Lütfen önce bir destinasyon seçin');
          return;
        }
        abp.message.confirm('Bu işlem destinasyona bağlı tüm müşterileri ve onların ürünlerini silecektir. Emin misiniz?', 'Emin misiniz?', function(isConfirmed){
          if(isConfirmed){
            abp.services.app.customerDestination.deleteByDestinationId({id: selectedDestinationId})
              .then(function(){
                abp.message.success('Destinasyon başarıyla boşaltıldı');
                customers=[];
                customerProducts={};
                renderCustomers();
              })
              .catch(function(error){
                abp.message.error(error.message || 'Destinasyon boşaltılırken bir hata oluştu');
              });
          }
        });
      });
    }

    var saveCustomersBtn=document.getElementById('SaveCustomersBtn');
    if(saveCustomersBtn){
      saveCustomersBtn.addEventListener('click', function(){
        if(!selectedDestinationId){
          abp.message.warn('Lütfen önce bir destinasyon seçin');
          return;
        }
        
        // Seçili checkbox'ları bul
        var checkboxes = document.querySelectorAll('#CustomersCheckboxList .customer-checkbox:checked');
        if(checkboxes.length === 0){
          abp.message.warn('Lütfen en az bir müşteri seçin');
          return;
        }
        
        saveCustomersBtn.disabled=true;
        var promises = [];
        
        checkboxes.forEach(function(checkbox){
          var customerId = checkbox.value;
          
          var data = {
            customerId: customerId,
            destinationId: selectedDestinationId
          };
          
          promises.push(
            post('api/services/app/CustomerDestination/Create', data)
              .catch(function(e){
                // Hata durumunda hata mesajını logla ama devam et
                var label = checkbox.nextElementSibling;
                var customerName = label ? label.textContent.trim() : 'Müşteri';
                console.error('Create customer destination error for ' + customerName + ':', e);
                return Promise.reject({customer: customerName, error: e});
              })
          );
        });
        
        // Tüm kayıtları bekle
        Promise.allSettled(promises)
          .then(function(results){
            var successCount = 0;
            var errorCount = 0;
            var errorMessages = [];
            
            results.forEach(function(result, index){
              if(result.status === 'fulfilled'){
                successCount++;
              } else {
                errorCount++;
                var checkbox = checkboxes[index];
                var label = checkbox.nextElementSibling;
                var customerName = label ? label.textContent.trim() : 'Müşteri';
                errorMessages.push(customerName);
              }
            });
            
            var modal=bootstrap.Modal.getInstance(document.getElementById('AddCustomerModal'));
            if(modal) modal.hide();
            
            // Müşteri listesini yeniden yükle
            loadCustomers();
            
            if(errorCount === 0){
              abp.message.success(successCount + ' müşteri başarıyla eklendi');
            } else {
              abp.message.warn(successCount + ' müşteri eklendi, ' + errorCount + ' müşteri eklenemedi: ' + errorMessages.join(', '));
            }
          })
          .catch(function(e){
            console.error('Save customers error:', e);
            abp.message.error('Müşteriler kaydedilirken hata oluştu');
          })
          .finally(function(){
            saveCustomersBtn.disabled=false;
          });
      });
    }

    var saveProductsBtn=document.getElementById('SaveProductsBtn');
    if(saveProductsBtn){
      saveProductsBtn.addEventListener('click', function(){
        var customerId=document.getElementById('AddProductCustomerId').value;
        if(!customerId){
          abp.message.warn('Müşteri bulunamadı');
          return;
        }
        
        // Seçili checkbox'ları bul
        var checkboxes = document.querySelectorAll('#ProductsCheckboxList .product-checkbox:checked');
        if(checkboxes.length === 0){
          abp.message.warn('Lütfen en az bir ürün seçin');
          return;
        }
        
        saveProductsBtn.disabled=true;
        var promises = [];
        
        checkboxes.forEach(function(checkbox){
          var productId = checkbox.value;
          var product = products.find(p => p.id === productId);
          if(!product) return;
          
          // Quantity ve unit değerlerini al
          var qtyInput = document.querySelector('.product-qty[data-product-id="' + productId + '"]');
          var unitSelect = document.querySelector('.product-unit[data-product-id="' + productId + '"]');
          
          var quantity = qtyInput ? normalizeQuantity(qtyInput.value) : 0;
          var unit = unitSelect ? (unitSelect.value || 'adet') : 'adet';
          
          var data = {
            customerId: customerId,
            productId: productId,
            productName: product.name || '',
            quantity: quantity,
            unit: unit
          };
          
          promises.push(
            post('api/services/app/CustomerProduct/Create', data)
              .catch(function(e){
                // Hata durumunda hata mesajını logla ama devam et
                console.error('Create product error for ' + product.name + ':', e);
                return Promise.reject({product: product.name, error: e});
              })
          );
        });
        
        // Tüm kayıtları bekle
        Promise.allSettled(promises)
          .then(function(results){
            var successCount = 0;
            var errorCount = 0;
            var errorMessages = [];
            
            results.forEach(function(result, index){
              if(result.status === 'fulfilled'){
                successCount++;
              } else {
                errorCount++;
                var checkbox = checkboxes[index];
                var label = checkbox.nextElementSibling;
                var productName = label ? label.textContent.trim() : 'Ürün';
                errorMessages.push(productName);
              }
            });
            
            var modal=bootstrap.Modal.getInstance(document.getElementById('AddProductModal'));
            if(modal) modal.hide();
            
            // Müşterinin ürünlerini yeniden yükle
            loadCustomerProducts(customerId);
            
            if(errorCount === 0){
              abp.message.success(successCount + ' ürün başarıyla eklendi');
            } else {
              abp.message.warn(successCount + ' ürün eklendi, ' + errorCount + ' ürün eklenemedi: ' + errorMessages.join(', '));
            }
          })
          .catch(function(e){
            console.error('Save products error:', e);
            abp.message.error('Ürünler kaydedilirken hata oluştu');
          })
          .finally(function(){
            saveProductsBtn.disabled=false;
          });
      });
    }

    // Product search input event listener
    var productSearchInput = document.getElementById('ProductSearchInput');
    if(productSearchInput){
      productSearchInput.addEventListener('input', function(){
        var searchTerm = this.value.trim();
        var customerId = document.getElementById('AddProductCustomerId').value;
        if(customerId){
          renderProductsCheckboxList(customerId, searchTerm);
        }
      });
    }

    // Customer search input event listener
    var customerSearchInput = document.getElementById('CustomerSearchInput');
    if(customerSearchInput){
      customerSearchInput.addEventListener('input', function(){
        var searchTerm = this.value.trim();
        renderCustomersCheckboxList(searchTerm);
      });
    }

    // Calculate button event listener
    var calculateBtn = document.getElementById('CalculateBtn');
    if(calculateBtn){
      calculateBtn.addEventListener('click', function(){
        if(!selectedDestinationId){
          abp.message.warn('Lütfen önce bir destinasyon seçin');
          return;
        }
        calculateTotalProducts();
      });
    }

    // Print calculation button event listener
    var printCalculationBtn = document.getElementById('PrintCalculationBtn');
    if(printCalculationBtn){
      printCalculationBtn.addEventListener('click', function(){
        printCalculationResults();
      });
    }

    // Print customers button event listener
    var printCustomersBtn = document.getElementById('PrintCustomersBtn');
    if(printCustomersBtn){
      printCustomersBtn.addEventListener('click', function(){
        if(!selectedDestinationId){
          abp.message.warn('Lütfen önce bir destinasyon seçin');
          return;
        }
        printCustomers();
      });
    }
  }

  var allCustomersForSelection = []; // Cache for customers available for selection
  
  function renderCustomersCheckboxList(searchTerm){
    var container=document.getElementById('CustomersCheckboxList');
    if(!container) return;
    container.innerHTML='';
    
    if(allCustomersForSelection.length === 0){
      container.innerHTML='<div class="col-12"><p class="text-muted">Müşteri bulunamadı</p></div>';
      return;
    }
    
    // Müşterileri filtrele (arama terimi varsa)
    var filteredCustomers = allCustomersForSelection;
    if(searchTerm && searchTerm.length >= 2){
      var searchLower = searchTerm.toLowerCase().trim();
      filteredCustomers = allCustomersForSelection.filter(c => {
        var fullName = ((c.name || '') + ' ' + (c.surName || '')).trim().toLowerCase();
        return fullName.includes(searchLower) || (c.name || '').toLowerCase().includes(searchLower) || (c.surName || '').toLowerCase().includes(searchLower);
      });
    }
    
    if(filteredCustomers.length === 0){
      container.innerHTML='<div class="col-12"><p class="text-muted">Arama sonucu bulunamadı</p></div>';
      return;
    }
    
    // Müşterileri alfabetik sırala
    var sortedCustomers = [...filteredCustomers].sort((a, b) => {
      var nameA = ((a.name || '') + ' ' + (a.surName || '')).trim().toLowerCase();
      var nameB = ((b.name || '') + ' ' + (b.surName || '')).trim().toLowerCase();
      return nameA.localeCompare(nameB);
    });
    
    sortedCustomers.forEach(customer => {
      var col = document.createElement('div');
      col.className = 'col-md-6 col-lg-4 mb-2';
      
      var itemDiv = document.createElement('div');
      itemDiv.className = 'd-flex align-items-center';
      itemDiv.style.padding = '6px 8px';
      itemDiv.style.border = '1px solid #dee2e6';
      itemDiv.style.borderRadius = '4px';
      itemDiv.style.minHeight = '40px';
      
      // Checkbox
      var checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.className = 'form-check-input customer-checkbox';
      checkbox.value = customer.id;
      checkbox.id = 'customer-' + customer.id;
      checkbox.style.marginTop = '0';
      checkbox.style.marginRight = '8px';
      checkbox.style.cursor = 'pointer';
      
      // Customer name label
      var customerName = (customer.name || '') + ' ' + (customer.surName || '');
      var label = document.createElement('label');
      label.htmlFor = 'customer-' + customer.id;
      label.className = 'form-check-label';
      label.style.margin = '0';
      label.style.flexGrow = '1';
      label.style.cursor = 'pointer';
      label.style.fontSize = '0.9rem';
      label.textContent = customerName.trim() || 'İsimsiz';
      
      itemDiv.appendChild(checkbox);
      itemDiv.appendChild(label);
      col.appendChild(itemDiv);
      container.appendChild(col);
    });
  }
  
  function calculateTotalProducts(){
    if(!selectedDestinationId || customers.length === 0){
      abp.message.warn('Hesaplama yapılacak müşteri bulunamadı');
      return;
    }

    // Tüm müşterilerin ürünlerini topla
    var aggregatedProducts = {}; // Key: productName_unit, Value: {productName, unit, totalQuantity}

    // Önce tüm müşterilerin ürünlerini yükle
    var promises = customers.map(function(customer){
      return loadCustomerProducts(customer.id);
    });

    Promise.all(promises).then(function(){
      // Tüm müşterilerin ürünlerini birleştir
      customers.forEach(function(customer){
        var customerProds = customerProducts[customer.id] || [];
        customerProds.forEach(function(cp){
          var key = (cp.productName || '').trim().toLowerCase() + '_' + (cp.unit || 'adet').toLowerCase();
          
          // Ürünün kategori bilgisini bul
          var product = products.find(function(p){
            return (p.name || '').trim().toLowerCase() === (cp.productName || '').trim().toLowerCase();
          });
          var category = product ? (product.category || '') : '';
          
          if(!aggregatedProducts[key]){
            aggregatedProducts[key] = {
              productName: cp.productName || '',
              unit: cp.unit || 'adet',
              category: category,
              totalQuantity: 0
            };
          }
          
          aggregatedProducts[key].totalQuantity += parseInt(cp.quantity || 0);
        });
      });

      // Array'e dönüştür ve kategorilere göre grupla
      var productsByCategory = {
        'Sebze': [],
        'Paket': [],
        'Soslar ve Süt Ürünleri': [],
        'İçecek': [],
        'Temizlik': []
      };
      
      Object.values(aggregatedProducts).forEach(function(product){
        var category = product.category || '';
        // Kategori eşleştirmesi
        if(category === 'Sebze'){
          productsByCategory['Sebze'].push(product);
        } else if(category === 'Paket'){
          productsByCategory['Paket'].push(product);
        } else if(category === 'Soslar ve Süt Ürünleri'){
          productsByCategory['Soslar ve Süt Ürünleri'].push(product);
        } else if(category === 'İçecek'){
          productsByCategory['İçecek'].push(product);
        } else if(category === 'Temizlik'){
          productsByCategory['Temizlik'].push(product);
        } else {
          // Kategori bilgisi yoksa veya tanımlı değilse Sebze'ye ekle
          productsByCategory['Sebze'].push(product);
        }
      });
      
      // Her kategorideki ürünleri alfabetik sırala
      Object.keys(productsByCategory).forEach(function(category){
        productsByCategory[category].sort(function(a, b){
          var nameA = (a.productName || '').toLowerCase();
          var nameB = (b.productName || '').toLowerCase();
          return nameA.localeCompare(nameB);
        });
      });

      // Global değişkende sakla (yazdırma için)
      calculatedProducts = productsByCategory;

      // Modal'ı doldur
      renderCalculationResults(productsByCategory);
      new bootstrap.Modal(document.getElementById('CalculationResultModal')).show();
    }).catch(function(e){
      console.error('Calculate products error:', e);
      abp.message.error('Hesaplama yapılırken bir hata oluştu');
    });
  }

  function renderCalculationResults(productsByCategory){
    var container = document.getElementById('CalculationResultBody');
    if(!container) return;

    // Toplam ürün sayısını kontrol et
    var totalCount = 0;
    Object.keys(productsByCategory).forEach(function(category){
      totalCount += productsByCategory[category].length;
    });

    if(totalCount === 0){
      container.innerHTML = '<div class="alert alert-info">Henüz ürün eklenmemiş.</div>';
      return;
    }

    var html = '<div id="CalculationResultsGrid" style="margin: 0; padding: 10px;">';
    
    // Kategori isimleri ve görüntüleme sırası
    var categoryOrder = [
      { key: 'Sebze', label: 'Gemüse (Sebze)' },
      { key: 'Paket', label: 'Verpackung (Paketleme)' },
      { key: 'Soslar ve Süt Ürünleri', label: 'Soßen und Milchprodukte (Soslar ve Süt Ürünleri)' },
      { key: 'İçecek', label: 'Getränke (İçecekler)' },
      { key: 'Temizlik', label: 'Reinigungsprodukte (Temizlik Ürünleri)' }
    ];
    
    categoryOrder.forEach(function(categoryInfo){
      var categoryProducts = productsByCategory[categoryInfo.key] || [];
      
      if(categoryProducts.length === 0) return; // Boş kategorileri gösterme
      
      // Önce alfabetik sırala (Türkçe karakter desteği ile)
      var sortedProducts = [...categoryProducts].sort(function(a, b){
        var nameA = (a.productName || '').trim();
        var nameB = (b.productName || '').trim();
        // Türkçe karakterleri düzgün sıralamak için localeCompare kullan
        return nameA.localeCompare(nameB, 'tr', { sensitivity: 'base', caseFirst: 'lower' });
      });
      
      // Kategori başlığı
      html += '<div style="margin-top: 20px; margin-bottom: 15px;">';
      html += '<h5 style="font-weight: bold; color: #333; border-bottom: 2px solid #007bff; padding-bottom: 5px; margin-bottom: 15px;">';
      html += categoryInfo.label;
      html += '</h5>';
      
      // Grid yapısı: 4 kolon, normal satır bazlı doldurma
      html += '<div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px 15px; font-size: 0.95rem;">';
      
      sortedProducts.forEach(function(product){
        var productName = (product.productName || 'İsimsiz');
        var quantity = (product.totalQuantity || 0);
        
        // Her ürün için bir container (kart benzeri)
        html += '<div style="display: grid; grid-template-columns: 1fr auto; gap: 8px; align-items: center; padding: 6px 10px; background-color: #f8f9fa; border: 1px solid #e0e0e0; border-radius: 4px;">';
        
        // Ürün adı - sol taraf, sola hizalı
        html += '<div style="text-align: left; color: #333; padding: 2px 0; word-wrap: break-word; overflow-wrap: break-word;">';
        html += productName;
        html += '</div>';
        
        // Rakam - sağ taraf, sağa hizalı
        html += '<div style="text-align: right; color: #333; font-weight: 600; min-width: 30px; font-size: 1rem;">';
        html += quantity;
        html += '</div>';
        
        html += '</div>'; // Ürün container kapat
      });
      
      html += '</div>'; // Grid container kapat
      html += '</div>'; // Kategori container kapat
    });
    
    html += '</div>'; // Ana container'ı kapat
    
    container.innerHTML = html;
  }

  function printCalculationResults(){
    if(!calculatedProducts || typeof calculatedProducts !== 'object'){
      abp.message.warn('Yazdırılacak içerik bulunamadı');
      return;
    }

    var printWindow = window.open('', '_blank');
    var destinationSelect = document.getElementById('DestinationSelect');
    var destinationName = destinationSelect ? destinationSelect.options[destinationSelect.selectedIndex].text : 'Bilinmeyen Destinasyon';
    var currentDate = new Date().toLocaleString('tr-TR');

    var printContent = '<!DOCTYPE html>';
    printContent += '<html><head><title>Toplam Ürün Listesi</title>';
    printContent += '<style>';
    printContent += 'body { font-family: Arial, sans-serif; margin: 10px; background-color: transparent; }';
    printContent += 'h1 { color: #333; margin: 5px 0 5px 0; font-size: 18px; }';
    printContent += 'h3 { color: #666; margin: 5px 0 10px 0; font-size: 13px; }';
    printContent += 'p { margin: 3px 0; font-size: 11px; }';
    printContent += 'h4 { color: #333; font-weight: bold; border-bottom: 1px solid #007bff; padding-bottom: 2px; margin: 8px 0 8px 0; font-size: 12px; }';
    printContent += '.products-grid { display: grid; grid-template-columns: repeat(6, 1fr); gap: 4px 5px; font-size: 10px; margin: 0 0 10px 0; }';
    printContent += '.product-item { display: grid; grid-template-columns: 1fr auto; gap: 3px; align-items: center; padding: 3px 4px; background-color: #f8f9fa; border: 0.5px solid #e0e0e0; border-radius: 2px; }';
    printContent += '.product-name { text-align: left; color: #333; padding: 0; word-wrap: break-word; overflow-wrap: break-word; font-size: 9px; line-height: 1.2; }';
    printContent += '.product-quantity { text-align: right; color: #333; font-weight: 600; min-width: 20px; font-size: 10px; }';
    printContent += '@media print { body { margin: 5px; background-color: transparent; } @page { margin: 0.5cm; } }';
    printContent += '</style></head><body>';
    printContent += '<h3>Destinasyon: ' + destinationName + '</h3>';
    
    // Kategori isimleri ve görüntüleme sırası (Almanca + Türkçe kısaltma)
    var categoryOrder = [
      { key: 'Sebze', label: 'Gemüse (Sebze)' },
      { key: 'Paket', label: 'Verpackung (Paket)' },
      { key: 'Soslar ve Süt Ürünleri', label: 'Soßen und Milchprodukte (Soslar)' },
      { key: 'İçecek', label: 'Getränke (İçecek)' },
      { key: 'Temizlik', label: 'Reinigungsprodukte (Temizlik)' }
    ];
    
    categoryOrder.forEach(function(categoryInfo){
      var categoryProducts = calculatedProducts[categoryInfo.key] || [];
      
      if(categoryProducts.length === 0) return; // Boş kategorileri gösterme
      
      // Kategori başlığı
      printContent += '<h4>' + categoryInfo.label + '</h4>';
      printContent += '<div class="products-grid">';
      
      categoryProducts.forEach(function(product){
        var productName = (product.productName || 'İsimsiz');
        var quantity = (product.totalQuantity || 0);
        
        // Her ürün için bir container
        printContent += '<div class="product-item">';
        // Ürün adı - sol taraf
        printContent += '<div class="product-name">' + productName + '</div>';
        // Rakam - sağ taraf
        printContent += '<div class="product-quantity">' + quantity + '</div>';
        printContent += '</div>';
      });
      
      printContent += '</div>';
    });
    
    printContent += '</body></html>';

    printWindow.document.write(printContent);
    printWindow.document.close();
    printWindow.focus();
    
    // Biraz bekle sonra yazdır (içeriğin yüklenmesi için)
    setTimeout(function(){
      printWindow.print();
      printWindow.close();
    }, 250);
  }

  function printCustomers(){
    if(!customers || customers.length === 0){
      abp.message.warn('Yazdırılacak müşteri bulunamadı');
      return;
    }

    var printWindow = window.open('', '_blank');
    var destinationSelect = document.getElementById('DestinationSelect');
    var destinationName = destinationSelect ? destinationSelect.options[destinationSelect.selectedIndex].text : 'Bilinmeyen Destinasyon';
    var currentDate = new Date().toLocaleString('tr-TR');

    var printContent = '<!DOCTYPE html>';
    printContent += '<html><head><title>Müşteri Listesi</title>';
    printContent += '<style>';
    printContent += 'body { font-family: Arial, sans-serif; margin: 20px; }';
    printContent += 'h1 { color: #333; margin-bottom: 10px; }';
    printContent += 'h3 { color: #666; margin-bottom: 20px; }';
    printContent += '.customer-list { margin-top: 20px; }';
    printContent += '.customer-item { padding: 12px; background-color: #f8f9fa; border: 1px solid #dee2e6; border-radius: 4px; margin-bottom: 8px; }';
    printContent += '.customer-number { color: #666; font-weight: bold; margin-right: 10px; }';
    printContent += '.customer-name { color: #333; font-weight: 600; }';
    printContent += '@media print { body { margin: 0; } @page { margin: 1cm; } }';
    printContent += '</style></head><body>';
    printContent += '<h1>Müşteri Listesi</h1>';
    printContent += '<h3>Destinasyon: ' + destinationName + '</h3>';
    printContent += '<p><strong>Tarih:</strong> ' + currentDate + '</p>';
    
    printContent += '<div class="customer-list">';
    
    customers.forEach(function(customer, index){
      var fullName = (customer.name || '') + ' ' + (customer.surName || '');
      fullName = fullName.trim();
      
      printContent += '<div class="customer-item">';
      printContent += '<span class="customer-number">' + (index + 1) + '.</span>';
      printContent += '<span class="customer-name">' + fullName + '</span>';
      printContent += '</div>';
    });
    
    printContent += '</div>';
    printContent += '</body></html>';

    printWindow.document.write(printContent);
    printWindow.document.close();
    printWindow.focus();
    
    // Biraz bekle sonra yazdır (içeriğin yüklenmesi için)
    setTimeout(function(){
      printWindow.print();
      printWindow.close();
    }, 250);
  }

  function loadAllCustomersForSelection(){
    // Tüm müşterileri yükle
    get('api/services/app/Customer/GetList', {skipCount:0, maxResultCount:200})
      .then(r=>{
        var allCustomers=r.result.items||r.result||[];
        // Seçili destinasyona bağlı müşterileri al
        get('api/services/app/CustomerDestination/GetByDestinationId', {id: selectedDestinationId})
          .then(r2=>{
            var items = [];
            if(r2 && r2.result){
              if(r2.result.items && Array.isArray(r2.result.items)){
                items = r2.result.items;
              } else if(Array.isArray(r2.result)){
                items = r2.result;
              }
            } else if(Array.isArray(r2)){
              items = r2;
            }
            var assignedCustomerIds = items.map(cd => cd.customerId);
            
            // Seçili destinasyona bağlı olmayan müşterileri filtrele
            allCustomersForSelection = allCustomers.filter(c => !assignedCustomerIds.includes(c.id));
            
            // Checkbox listesini render et
            var searchInput = document.getElementById('CustomerSearchInput');
            renderCustomersCheckboxList(searchInput ? searchInput.value : '');
          })
          .catch(e=>{ 
            console.error('Load customer destinations error:', e);
            allCustomersForSelection = allCustomers;
            var searchInput = document.getElementById('CustomerSearchInput');
            renderCustomersCheckboxList(searchInput ? searchInput.value : '');
          });
      })
      .catch(e=>{ 
        console.error('Load all customers error:', e);
        allCustomersForSelection = [];
        renderCustomersCheckboxList('');
      });
  }

  function init(){
    loadDestinations();
    loadProducts();
    wire();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
