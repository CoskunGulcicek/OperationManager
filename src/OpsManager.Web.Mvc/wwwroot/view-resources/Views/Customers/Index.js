(function(){
  var customersTable = null;
  var customersData = [];
  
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

  function loadDestinations(){
    return get('api/services/app/Destination/GetList', {skipCount:0, maxResultCount:200})
      .then(r=>r.result.items||r.result||[]);
  }

  function loadProducts(){
    return get('api/services/app/Product/GetList', {skipCount:0, maxResultCount:200})
      .then(r=>r.result.items||r.result||[]);
  }

  function loadCustomers(){
    return get('api/services/app/Customer/GetList', {skipCount:0, maxResultCount:200})
      .then(function(r){
        customersData = r.result.items || r.result || [];
        initDataTable();
      })
      .catch(function(e){ 
        console.error('Load customers error:', e); 
        abp.message.error('Failed to load customers'); 
      });
  }

  function initDataTable(){
    // Eğer DataTable zaten varsa yok et
    if(customersTable){
      customersTable.destroy();
      customersTable = null;
      $('#CustomersTable').empty();
    }
    
    // Tablo HTML'ini oluştur
    var tableHtml = '<thead><tr><th>Name</th><th>Actions</th></tr></thead><tbody>';
    
    customersData.forEach(function(item){
      var fullName = ((item.name || '') + ' ' + (item.surName || '')).trim();
      tableHtml += '<tr>';
      tableHtml += '<td>' + (fullName || 'İsimsiz') + '</td>';
      tableHtml += '<td>';
      tableHtml += '<button class="btn btn-sm btn-primary me-1 edit-btn" data-id="' + item.id + '">Düzelt</button>';
      tableHtml += '<button class="btn btn-sm btn-danger me-1 delete-btn" data-id="' + item.id + '">Sil</button>';
      tableHtml += '<button class="btn btn-sm btn-secondary assign-btn" data-id="' + item.id + '">Assign Product</button>';
      tableHtml += '</td>';
      tableHtml += '</tr>';
    });
    
    tableHtml += '</tbody>';
    $('#CustomersTable').html(tableHtml);
    
    // DataTable başlat
    customersTable = new DataTable('#CustomersTable', {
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
        { targets: [1], orderable: false, searchable: false }
      ]
    });
    
    // Event listeners
    $('#CustomersTable tbody').on('click', '.edit-btn', function(e){
      e.preventDefault();
      var id = $(this).data('id');
      openEditModal(id);
    });
    
    $('#CustomersTable tbody').on('click', '.delete-btn', function(e){
      e.preventDefault();
      var id = $(this).data('id');
      deleteCustomer(id);
    });
    
    $('#CustomersTable tbody').on('click', '.assign-btn', function(e){
      e.preventDefault();
      var id = $(this).data('id');
      openAssignProduct(id);
    });
  }

  function fillDestinationsForEdit(destinations){
    return new Promise(function(resolve){
      var sel = document.getElementById('CustomerEditDestinationSelect');
      if(!sel) { resolve(); return; }
      sel.innerHTML = '<option value="">'+abp.localization.localize('NotSelected','OpsManager')+'</option>';
      if(destinations && destinations.length > 0){
        destinations.forEach(function(d){
          var o = document.createElement('option');
          o.value = d.id;
          o.textContent = d.name;
          sel.appendChild(o);
        });
      }
      resolve();
    });
  }

  function openEditModal(id){
    Promise.all([get('api/services/app/Customer/Get', {id: id}), loadDestinations()])
      .then(function(results){
        var customer = results[0].result || results[0];
        if(!customer || !customer.id){
          abp.message.error('Invalid customer data received');
          return;
        }
        var destinations = results[1];
        fillDestinationsForEdit(destinations).then(function(){
          var form = document.getElementById('CustomerEditForm');
          if(!form){
            abp.message.error('Form not found');
            return;
          }
          form.Id.value = customer.id;
          form.Name.value = customer.name || '';
          form.SurName.value = customer.surName || '';
          new bootstrap.Modal(document.getElementById('CustomerEditModal')).show();
        });
      })
      .catch(function(e){
        console.error('Load error:', e);
        abp.message.error(e.error?.message || e.message || 'Failed to load customer');
      });
  }

  function deleteCustomer(id){
    abp.message.confirm('Bu müşteriyi silmek istediğinizden emin misiniz?', 'Onay', function(isConfirmed){
      if(!isConfirmed) return;
      abp.services.app.customer.delete({ id: id })
        .then(function(){
          loadCustomers();
          abp.message.success('Customer deleted successfully');
        })
        .catch(function(e){
          console.error('Delete error:', e);
          abp.message.error(e.error?.message || e.message || 'Failed to delete customer');
        });
    });
  }

  function fillProducts(){
    return loadProducts().then(function(items){
      var sel = document.getElementById('ProductSelect');
      if(!sel) return;
      sel.innerHTML = '';
      items.forEach(function(p){
        var o = document.createElement('option');
        o.value = p.id;
        o.textContent = p.name + ' ('+(p.type||'')+')';
        sel.appendChild(o);
      });
    }).catch(function(e){
      console.error('Load products error:', e);
      abp.message.error('Failed to load products');
    });
  }

  function openAssignProduct(customerId){
    document.getElementById('AssignCustomerId').value = customerId;
    fillProducts().then(function(){
      document.getElementById('AssignProductForm').reset();
      document.getElementById('AssignCustomerId').value = customerId;
      new bootstrap.Modal(document.getElementById('AssignProductModal')).show();
    });
  }

  function wire(){
    var createBtn = document.getElementById('CreateCustomerBtn');
    if(createBtn){
      createBtn.addEventListener('click', function(){
        document.getElementById('CustomerCreateForm').reset();
        new bootstrap.Modal(document.getElementById('CustomerCreateModal')).show();
      });
    }
    
    var saveBtn = document.getElementById('SaveCustomerBtn');
    if(saveBtn){
      saveBtn.addEventListener('click', function(){
        var form = document.getElementById('CustomerCreateForm');
        if(!form.Name.value){ abp.message.warn('Name is required'); return; }
        var data = {
          name: form.Name.value,
          surName: null,
          listId: null
        };
        saveBtn.disabled = true;
        post('api/services/app/Customer/Create', data)
          .then(function(){
            var modal = bootstrap.Modal.getInstance(document.getElementById('CustomerCreateModal'));
            if(modal) modal.hide();
            form.reset();
            loadCustomers();
            abp.message.success('Customer created successfully');
          })
          .catch(function(e){
            console.error('Create error:', e);
            abp.message.error(e.error?.message || 'Failed to create customer');
          })
          .finally(function(){ saveBtn.disabled = false; });
      });
    }
    
    var updateBtn = document.getElementById('UpdateCustomerBtn');
    if(updateBtn){
      updateBtn.addEventListener('click', function(){
        var form = document.getElementById('CustomerEditForm');
        if(!form.Name.value){ abp.message.warn('Name is required'); return; }
        var data = {
          id: form.Id.value,
          name: form.Name.value,
          surName: form.SurName.value || null,
          listId: null
        };
        updateBtn.disabled = true;
        put('api/services/app/Customer/Update', data)
          .then(function(){
            var modal = bootstrap.Modal.getInstance(document.getElementById('CustomerEditModal'));
            if(modal) modal.hide();
            form.reset();
            loadCustomers();
            abp.message.success('Customer updated successfully');
          })
          .catch(function(e){
            console.error('Update error:', e);
            abp.message.error(e.error?.message || e.message || 'Failed to update customer');
          })
          .finally(function(){ updateBtn.disabled = false; });
      });
    }
    
    var assignBtn = document.getElementById('AssignProductBtn');
    if(assignBtn){
      assignBtn.addEventListener('click', function(){
        var form = document.getElementById('AssignProductForm');
        var customerId = document.getElementById('AssignCustomerId').value;
        var productId = form.ProductSelect.value;
        if(!productId){ abp.message.warn('Please select a product'); return; }
        var productName = form.ProductSelect.selectedOptions[0]?.textContent || '';
        var quantity = parseInt(form.Quantity.value) || 1;
        assignBtn.disabled = true;
        post('api/services/app/Customer/AssignProduct', {customerId: customerId, productId: productId, productName: productName, quantity: quantity})
          .then(function(){
            var modal = bootstrap.Modal.getInstance(document.getElementById('AssignProductModal'));
            if(modal) modal.hide();
            form.reset();
            abp.message.success('Product assigned successfully');
            loadCustomers();
          })
          .catch(function(e){
            console.error('Assign error:', e);
            abp.message.error(e.error?.message || 'Failed to assign product');
          })
          .finally(function(){ assignBtn.disabled = false; });
      });
    }
  }

  document.addEventListener('DOMContentLoaded', function(){
    wire();
    loadCustomers();
  });
})();
