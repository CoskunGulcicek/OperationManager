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

  function loadDestinations(){
    return get('api/services/app/Destination/GetList', {skipCount:0, maxResultCount:200})
      .then(r=>{
        var items=r.result.items||r.result||[];
        var sel=document.getElementById('DestinationSelect');
        if(!sel) return;
        sel.innerHTML='<option value="">@L("NotSelected")</option>';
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
        sel.innerHTML='<option value="">@L("NotSelected")</option>';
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
    get('api/services/app/CustomerProduct/GetByCustomerId', {id: customerId})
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
      })
      .catch(e=>{ 
        console.error('Load customer products error:', e);
        var grid=document.getElementById('products-grid-'+customerId);
        if(grid) grid.innerHTML='<div class="col-12"><p class="text-danger">Ürünler yüklenirken hata oluştu: '+(e.error?.message||e.message||'Bilinmeyen hata')+'</p></div>';
      });
  }

  function renderCustomers(){
    var container=document.getElementById('CustomersContainer');
    if(!container) return;
    container.innerHTML='';
    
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
      cardHeader.className='card-header d-flex justify-content-between align-items-center';
      var customerName=(c.name||'')+' '+(c.surName||'');
      cardHeader.innerHTML='<h5 class="mb-0 fw-bold">'+customerName+'</h5><div><button class="btn btn-sm btn-warning me-2" onclick="addProductToCustomer(\''+c.id+'\')">Ürün Ekle</button><button class="btn btn-sm btn-danger" onclick="deleteCustomer(\''+c.id+'\')">Listeden Sil</button></div>';
      
      // Card Body - Products
      var cardBody=document.createElement('div');
      cardBody.className='card-body';
      cardBody.id='products-'+c.id;
      cardBody.innerHTML='<div class="row" id="products-grid-'+c.id+'"><div class="col-12"><p class="text-muted">Yükleniyor...</p></div></div>';
      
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
      grid.innerHTML='<div class="col-12"><p class="text-muted">Henüz ürün eklenmemiş</p></div>';
      return;
    }
    items.forEach(cp=>{
      var col=document.createElement('div');
      col.className='col-md-3 mb-2';
      var unitText=cp.unit ? (cp.quantity||0)+' '+cp.unit : (cp.quantity||0);
      col.innerHTML='<div class="card border"><div class="card-body p-2"><div class="d-flex justify-content-between align-items-center"><div><strong>'+(cp.productName||'')+'</strong><br><small class="text-muted">'+unitText+'</small></div><button class="btn btn-sm btn-danger" onclick="deleteCustomerProduct(\''+cp.id+'\',\''+customerId+'\')" title="Sil">×</button></div></div></div>';
      grid.appendChild(col);
    });
  }

  window.addProductToCustomer=function(customerId){
    document.getElementById('AddProductCustomerId').value=customerId;
    document.getElementById('AddProductForm').reset();
    document.getElementById('AddProductCustomerId').value=customerId;
    new bootstrap.Modal(document.getElementById('AddProductModal')).show();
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
        loadAllCustomersForSelection();
        new bootstrap.Modal(document.getElementById('AddCustomerModal')).show();
      });
    }

    var saveCustomerBtn=document.getElementById('SaveCustomerBtn');
    if(saveCustomerBtn){
      saveCustomerBtn.addEventListener('click', function(){
        var form=document.getElementById('AddCustomerForm');
        var customerId=form.CustomerSelect.value;
        if(!customerId){
          abp.message.warn('Lütfen bir müşteri seçin');
          return;
        }
        saveCustomerBtn.disabled=true;
        // CustomerDestination kaydı oluştur
        post('api/services/app/CustomerDestination/Create', {
          customerId: customerId,
          destinationId: selectedDestinationId
        })
          .then(function(){
            var modal=bootstrap.Modal.getInstance(document.getElementById('AddCustomerModal'));
            if(modal) modal.hide();
            form.reset();
            loadCustomers();
            abp.message.success('Müşteri eklendi');
          })
          .catch(e=>{
            console.error('Create customer destination error:', e);
            abp.message.error(e.error?.message || e.message || 'Müşteri eklenemedi');
          })
          .finally(()=>{ saveCustomerBtn.disabled=false; });
      });
    }

    var saveProductBtn=document.getElementById('SaveProductBtn');
    if(saveProductBtn){
      saveProductBtn.addEventListener('click', function(){
        var form=document.getElementById('AddProductForm');
        var customerId=form.CustomerId.value;
        if(!form.ProductId.value){
          abp.message.warn('Lütfen bir ürün seçin');
          return;
        }
        if(!form.Unit.value){
          abp.message.warn('Lütfen bir birim seçin');
          return;
        }
        var product=products.find(p=>p.id===form.ProductId.value);
        var data={
          customerId: customerId,
          productId: form.ProductId.value,
          productName: product ? product.name : '',
          quantity: parseInt(form.Quantity.value)||1,
          unit: form.Unit.value
        };
        saveProductBtn.disabled=true;
        post('api/services/app/CustomerProduct/Create', data)
          .then(function(){
            var modal=bootstrap.Modal.getInstance(document.getElementById('AddProductModal'));
            if(modal) modal.hide();
            form.reset();
            form.CustomerId.value=customerId;
            loadCustomerProducts(customerId);
            abp.message.success('Ürün eklendi');
          })
          .catch(e=>{
            console.error('Create product error:', e);
            abp.message.error(e.error?.message || 'Ürün eklenemedi');
          })
          .finally(()=>{ saveProductBtn.disabled=false; });
      });
    }
  }

  var allCustomersForSelection = []; // Cache for customers available for selection
  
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
            var sel=document.getElementById('AddCustomerSelect');
            if(!sel) return;
            sel.innerHTML='<option value="">@L("NotSelected")</option>';
            allCustomersForSelection = [];
            // Seçili destinasyona bağlı olmayan müşterileri göster
            allCustomers.forEach(c=>{
              if(!assignedCustomerIds.includes(c.id)){
                var o=document.createElement('option');
                o.value=c.id;
                o.textContent=(c.name||'')+' '+(c.surName||'');
                sel.appendChild(o);
                allCustomersForSelection.push(c); // Cache the customer data
              }
            });
          })
          .catch(e=>{ console.error('Load customer destinations error:', e); });
      })
      .catch(e=>{ console.error('Load all customers error:', e); });
  }

  function init(){
    loadDestinations();
    loadProducts();
    wire();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
