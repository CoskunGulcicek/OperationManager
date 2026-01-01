(function(){
  var PRODUCT_CATEGORIES = ['Sebze','Paket','Soslar ve Süt Ürünleri','İçecek','Temizlik'];
  var productsTable = null;
  var productsData = [];
  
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

  function put(u,d){
    return fetch(abp.appPath+u,{method:'PUT',headers:headers(),body:JSON.stringify(d||{})})
      .then(r=>{
        if(!r.ok) return r.text().then(txt=>{ 
          try{ return Promise.reject(JSON.parse(txt)); } 
          catch(e){ return Promise.reject({error:{message:txt}}); }
        });
        return r.json();
      });
  }

  function get(u, params){
    var queryString = params ? '?' + new URLSearchParams(params).toString() : '';
    return fetch(abp.appPath+u+queryString,{method:'GET',headers:headers()})
      .then(r=>{
        if(!r.ok) return r.text().then(txt=>{ 
          try{ return Promise.reject(JSON.parse(txt)); } 
          catch(e){ return Promise.reject({error:{message:txt}}); }
        });
        return r.json();
      });
  }

  function load(){
    get('api/services/app/Product/GetList', {skipCount:0, maxResultCount:200})
      .then(function(r){
        productsData = r.result.items || r.result || [];
        initDataTable();
      })
      .catch(function(e){ 
        console.error('Load error:', e); 
        abp.message.error(e.error?.message || 'Failed to load products'); 
      });
  }

  function initDataTable(){
    // Eğer DataTable zaten varsa yok et
    if(productsTable){
      productsTable.destroy();
      productsTable = null;
      $('#ProductsTable').empty();
    }
    
    // Tablo HTML'ini oluştur
    var tableHtml = '<thead><tr><th>Name</th><th>Kategori</th><th>Favori</th><th>Actions</th></tr></thead><tbody>';
    
    productsData.forEach(function(item){
      tableHtml += '<tr>';
      tableHtml += '<td>' + (item.name || '') + '</td>';
      tableHtml += '<td>' + (item.category || '-') + '</td>';
      tableHtml += '<td>';
      if(item.isFavorite){
        tableHtml += '<button class="btn btn-sm btn-link p-0 favorite-btn" data-id="' + item.id + '" data-favorite="true" title="Favorilerden çıkar">❤️</button>';
      } else {
        tableHtml += '<button class="btn btn-sm btn-link p-0 favorite-btn" data-id="' + item.id + '" data-favorite="false" title="Favorilere ekle">🤍</button>';
      }
      tableHtml += '</td>';
      tableHtml += '<td>';
      tableHtml += '<button class="btn btn-sm btn-primary me-1 edit-btn" data-id="' + item.id + '">Düzelt</button>';
      tableHtml += '<button class="btn btn-sm btn-danger delete-btn" data-id="' + item.id + '">Sil</button>';
      tableHtml += '</td>';
      tableHtml += '</tr>';
    });
    
    tableHtml += '</tbody>';
    $('#ProductsTable').html(tableHtml);
    
    // DataTable başlat
    productsTable = new DataTable('#ProductsTable', {
      pageLength: 10,
      lengthMenu: [10, 25, 50, 100],
      language: {
        search: 'Ara:',
        lengthMenu: '_MENU_ kayıt göster',
        info: '_START_ - _END_ / _TOTAL_ kayıt',
        infoEmpty: '0 - 0 / 0 kayıt',
        infoFiltered: '(_MAX_ kayıt içinden filtrelendi)',
        paginate: {
          first: 'İlk',
          last: 'Son',
          next: 'Sonraki',
          previous: 'Önceki'
        },
        emptyTable: 'Kayıt bulunamadı',
        zeroRecords: 'Eşleşen kayıt bulunamadı'
      },
      order: [[0, 'asc']],
      columnDefs: [
        { targets: [2, 3], orderable: false, searchable: false }
      ]
    });
    
    // Event listeners
    $('#ProductsTable tbody').on('click', '.favorite-btn', function(e){
      e.preventDefault();
      var id = $(this).data('id');
      var isFavorite = $(this).data('favorite');
      toggleFavorite(id, !isFavorite, $(this));
    });
    
    $('#ProductsTable tbody').on('click', '.edit-btn', function(e){
      e.preventDefault();
      var id = $(this).data('id');
      openEditModal(id);
    });
    
    $('#ProductsTable tbody').on('click', '.delete-btn', function(e){
      e.preventDefault();
      var id = $(this).data('id');
      deleteProduct(id);
    });
  }

  function openEditModal(id){
    get('api/services/app/Product/Get', {id: id})
      .then(function(r){
        var product = r.result || r;
        if(!product || !product.id){
          abp.message.error('Invalid product data received');
          return;
        }
        var form = document.getElementById('ProductEditForm');
        if(!form){
          abp.message.error('Form not found');
          return;
        }
        form.Id.value = product.id;
        form.Name.value = product.name || '';
        form.Category.value = product.category || '';
        if(form.IsFavorite) form.IsFavorite.checked = product.isFavorite || false;
        new bootstrap.Modal(document.getElementById('ProductEditModal')).show();
      })
      .catch(function(e){
        console.error('Get error:', e);
        abp.message.error(e.error?.message || e.message || 'Failed to load product');
      });
  }

  function deleteProduct(id){
    abp.message.confirm('Bu ürünü silmek istediğinizden emin misiniz?', 'Onay', function(isConfirmed){
      if(!isConfirmed) return;
      abp.services.app.product.delete({ id: id })
        .then(function(){
          load();
          abp.message.success('Product deleted successfully');
        })
        .catch(function(e){
          console.error('Delete error:', e);
          abp.message.error(e.error?.message || e.message || 'Failed to delete product');
        });
    });
  }

  function toggleFavorite(id, newFavoriteValue, btn){
    btn.prop('disabled', true);
    
    get('api/services/app/Product/Get', {id: id})
      .then(function(r){
        var product = r.result || r;
        if(!product || !product.id){
          abp.message.error('Ürün bulunamadı');
          btn.prop('disabled', false);
          return;
        }
        
        var updateData = {
          id: product.id,
          name: product.name,
          category: product.category,
          isFavorite: newFavoriteValue
        };
        
        return put('api/services/app/Product/Update', updateData);
      })
      .then(function(response){
        if(!response) return;
        
        // Butonu güncelle
        if(newFavoriteValue){
          btn.html('❤️');
          btn.data('favorite', true);
          btn.attr('title', 'Favorilerden çıkar');
        } else {
          btn.html('🤍');
          btn.data('favorite', false);
          btn.attr('title', 'Favorilere ekle');
        }
        btn.prop('disabled', false);
        abp.message.success(newFavoriteValue ? 'Ürün favorilere eklendi' : 'Ürün favorilerden çıkarıldı');
      })
      .catch(function(e){
        console.error('Toggle favorite error:', e);
        abp.message.error(e.error?.message || e.message || 'Favori durumu güncellenemedi');
        btn.prop('disabled', false);
      });
  }

  function wire(){
    var createBtn = document.getElementById('CreateProductBtn');
    if(createBtn){
      createBtn.addEventListener('click', function(){
        var form = document.getElementById('ProductCreateForm');
        form.reset();
        if(form.Category) form.Category.value = '';
        new bootstrap.Modal(document.getElementById('ProductCreateModal')).show();
      });
    }
    
    var saveBtn = document.getElementById('SaveProductBtn');
    if(saveBtn){
      saveBtn.addEventListener('click', function(){
        var f = document.getElementById('ProductCreateForm');
        if(!f.Name.value){ abp.message.warn('Name is required'); return; }
        if(!f.Category.value){ abp.message.warn('Kategori seçmelisiniz'); return; }
        if(PRODUCT_CATEGORIES.indexOf(f.Category.value) === -1){ abp.message.warn('Kategori geçerli değil'); return; }
        var data = {
          name: f.Name.value,
          category: f.Category.value
        };
        saveBtn.disabled = true;
        post('api/services/app/Product/Create', data)
          .then(function(){
            var modal = bootstrap.Modal.getInstance(document.getElementById('ProductCreateModal'));
            if(modal) modal.hide();
            f.reset();
            load();
            abp.message.success('Product created successfully');
          })
          .catch(function(e){ 
            console.error('Create error:', e); 
            abp.message.error(e.error?.message || 'Failed to create product'); 
          })
          .finally(function(){ saveBtn.disabled = false; });
      });
    }
    
    var updateBtn = document.getElementById('UpdateProductBtn');
    if(updateBtn){
      updateBtn.addEventListener('click', function(){
        var f = document.getElementById('ProductEditForm');
        if(!f.Name.value){ abp.message.warn('Name is required'); return; }
        if(!f.Category.value){ abp.message.warn('Kategori seçmelisiniz'); return; }
        if(PRODUCT_CATEGORIES.indexOf(f.Category.value) === -1){ abp.message.warn('Kategori geçerli değil'); return; }
        var data = {
          id: f.Id.value,
          name: f.Name.value,
          category: f.Category.value,
          isFavorite: f.IsFavorite ? f.IsFavorite.checked : false
        };
        updateBtn.disabled = true;
        put('api/services/app/Product/Update', data)
          .then(function(){
            var modal = bootstrap.Modal.getInstance(document.getElementById('ProductEditModal'));
            if(modal) modal.hide();
            f.reset();
            load();
            abp.message.success('Product updated successfully');
          })
          .catch(function(e){ 
            console.error('Update error:', e); 
            abp.message.error(e.error?.message || e.message || 'Failed to update product');
          })
          .finally(function(){ updateBtn.disabled = false; });
      });
    }
  }

  document.addEventListener('DOMContentLoaded', function(){ 
    wire(); 
    load();
  });
})();
