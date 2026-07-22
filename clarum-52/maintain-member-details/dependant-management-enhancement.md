# Dependant Management Enhancement Plan

## Overview
Add full CRUD (Create, Read, Update, Delete) operations for dependants directly within the Member Detail page, eliminating the need to navigate to a separate DependantDetailView for basic operations.

## Current State Analysis

### Backend (✅ Mostly Complete)
The backend already has robust dependant management endpoints:

**Existing Endpoints:**
- `GET /members/{member_id}/dependants` - List all dependants for a member
- `POST /members/{member_id}/dependants` - Create new dependant
- `GET /members/{member_id}/dependants/{dependant_id}` - Get single dependant
- `PATCH /members/{member_id}/dependants/{dependant_id}` - Update dependant

**Missing Endpoint:**
- `DELETE /members/{member_id}/dependants/{dependant_id}` - Delete/remove dependant

**Models & Schemas:**
- [`Dependant`](../../../clarum-healthcare-admin-backend/app/models/members.py:47) model with all required fields
- [`DependantCreate`](../../../clarum-healthcare-admin-backend/app/schemas/members.py:65) schema for creation
- [`DependantUpdate`](../../../clarum-healthcare-admin-backend/app/schemas/members.py:76) schema for updates
- [`DependantResponse`](../../../clarum-healthcare-admin-backend/app/schemas/members.py:89) schema for responses

**Dependant Fields:**
- `id` - Primary key
- `member_id` - Foreign key to member
- `dependant_relationship` - spouse | life_partner | child | student | adult_dependant | disabled_dependant
- `id_number` - SA ID (optional)
- `first_name` - Required
- `surname` - Required
- `date_of_birth` - Required
- `gender` - male | female
- `status` - active | suspended | cancelled
- `dependant_code` - Unique code (e.g., "01", "02")
- `effective_from` - Optional start date
- `effective_to` - Optional end date

### Frontend (⚠️ Needs Enhancement)

**Current Implementation in [`MemberDetailView.vue`](../../src/views/MemberDetailView.vue:1):**
- ✅ Displays dependants list in "Dependants" tab (lines 236-266)
- ✅ Has "Add Dependant" modal (lines 541-589)
- ✅ Can create new dependants via modal
- ❌ Clicking dependant navigates to separate DependantDetailView
- ❌ No inline edit capability
- ❌ No delete/remove functionality

**Current Flow:**
1. User views Member Detail page
2. Clicks "Dependants" tab
3. Sees list of dependants
4. Can add new dependant via modal
5. Must navigate to DependantDetailView to edit/view details

**Desired Flow:**
1. User views Member Detail page
2. Clicks "Dependants" tab
3. Sees list of dependants with inline actions
4. Can add, edit, or remove dependants without leaving the page

## Implementation Plan

### Phase 1: Backend - Add Delete Endpoint

**File:** [`clarum-healthcare-admin-backend/app/routers/members.py`](../../../clarum-healthcare-admin-backend/app/routers/members.py:1)

Add new DELETE endpoint after the existing PATCH endpoint (after line 277):

```python
@router.delete("/{member_id}/dependants/{dependant_id}", status_code=204)
async def delete_dependant(
    member_id: int,
    dependant_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Remove a dependant from a member.
    Note: This is a soft delete - sets status to 'cancelled' and effective_to to today.
    """
    await get_member_scoped(member_id, db, current_user)
    result = await db.execute(
        select(Dependant).where(Dependant.id == dependant_id, Dependant.member_id == member_id)
    )
    dependant = result.scalar_one_or_none()
    if not dependant:
        raise HTTPException(status_code=404, detail="Dependant not found")
    
    # Soft delete: set status to cancelled and effective_to to today
    from datetime import date
    dependant.status = "cancelled"
    dependant.effective_to = date.today()
    
    await db.commit()
    return None
```

**Considerations:**
- Use soft delete (status change) rather than hard delete to maintain audit trail
- Set `effective_to` to current date
- Return 204 No Content on success
- Verify member ownership via `get_member_scoped`

### Phase 2: Frontend - Enhanced Dependants Tab UI

**File:** [`src/views/MemberDetailView.vue`](../../src/views/MemberDetailView.vue:1)

#### 2.1 Update Dependants Tab Display (lines 236-266)

Replace the current dependants list with an enhanced version that includes:
- Inline edit mode toggle
- Delete/remove button
- Better visual hierarchy
- Prevent navigation when editing

**Current Structure:**
```vue
<div v-for="dep in dependants" @click="$router.push(...)">
  <!-- Display only -->
</div>
```

**Enhanced Structure:**
```vue
<div v-for="dep in dependants" :key="dep.id">
  <!-- View mode: shows data with Edit/Delete buttons -->
  <div v-if="editingDependantId !== dep.id">
    <!-- Display fields -->
    <div class="actions">
      <button @click="startEditDependant(dep)">Edit</button>
      <button @click="confirmDeleteDependant(dep)">Remove</button>
    </div>
  </div>
  
  <!-- Edit mode: inline form -->
  <div v-else>
    <form @submit.prevent="saveDependant(dep.id)">
      <!-- Editable fields -->
      <div class="actions">
        <button type="submit">Save</button>
        <button @click="cancelEditDependant">Cancel</button>
      </div>
    </form>
  </div>
</div>
```

#### 2.2 Add State Management

Add new reactive variables in the script section:

```javascript
const editingDependantId = ref(null)
const editingDependantData = ref({})
const showDeleteConfirmModal = ref(false)
const dependantToDelete = ref(null)
```

#### 2.3 Add CRUD Functions

**Edit Functions:**
```javascript
function startEditDependant(dep) {
  editingDependantId.value = dep.id
  editingDependantData.value = { ...dep }
}

function cancelEditDependant() {
  editingDependantId.value = null
  editingDependantData.value = {}
}

async function saveDependant(dependantId) {
  saving.value = true
  try {
    const response = await api.patch(
      `/members/${memberId}/dependants/${dependantId}`,
      editingDependantData.value
    )
    // Update local state
    const index = dependants.value.findIndex(d => d.id === dependantId)
    if (index !== -1) {
      dependants.value[index] = response.data
    }
    editingDependantId.value = null
  } catch (e) {
    console.error('Failed to update dependant:', e)
    // Show error message
  } finally {
    saving.value = false
  }
}
```

**Delete Functions:**
```javascript
function confirmDeleteDependant(dep) {
  dependantToDelete.value = dep
  showDeleteConfirmModal.value = true
}

async function deleteDependant() {
  if (!dependantToDelete.value) return
  saving.value = true
  try {
    await api.delete(
      `/members/${memberId}/dependants/${dependantToDelete.value.id}`
    )
    // Remove from local state
    dependants.value = dependants.value.filter(
      d => d.id !== dependantToDelete.value.id
    )
    showDeleteConfirmModal.value = false
    dependantToDelete.value = null
  } catch (e) {
    console.error('Failed to delete dependant:', e)
    // Show error message
  } finally {
    saving.value = false
  }
}
```

#### 2.4 Add Delete Confirmation Modal

Add modal component after the existing modals (after line 650):

```vue
<!-- Delete Dependant Confirmation Modal -->
<div v-if="showDeleteConfirmModal" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
  <div class="bg-white rounded-xl shadow-2xl w-full max-w-md p-6">
    <h3 class="text-lg font-semibold text-gray-900 mb-4">Remove Dependant</h3>
    <p class="text-sm text-gray-600 mb-6">
      Are you sure you want to remove 
      <span class="font-medium">{{ dependantToDelete?.first_name }} {{ dependantToDelete?.surname }}</span>?
      This will set their status to cancelled and end date to today.
    </p>
    <div class="flex justify-end space-x-3">
      <button @click="showDeleteConfirmModal = false" class="btn-secondary">Cancel</button>
      <button @click="deleteDependant" :disabled="saving" class="btn-danger">
        {{ saving ? 'Removing...' : 'Remove Dependant' }}
      </button>
    </div>
  </div>
</div>
```

### Phase 3: UI/UX Enhancements

#### 3.1 Improved Dependant Card Layout

```vue
<div class="space-y-3">
  <div
    v-for="dep in dependants"
    :key="dep.id"
    class="border border-gray-200 rounded-lg overflow-hidden"
  >
    <!-- View Mode -->
    <div v-if="editingDependantId !== dep.id" class="p-4">
      <div class="flex items-start justify-between">
        <!-- Left: Avatar + Info -->
        <div class="flex items-center space-x-3 flex-1">
          <div class="h-10 w-10 rounded-full bg-indigo-100 flex items-center justify-center flex-shrink-0">
            <span class="text-indigo-700 text-sm font-medium">
              {{ dep.first_name[0] }}{{ dep.surname[0] }}
            </span>
          </div>
          <div class="flex-1 min-w-0">
            <div class="flex items-center gap-2">
              <p class="text-sm font-medium text-gray-900">
                {{ dep.first_name }} {{ dep.surname }}
              </p>
              <span :class="`badge-${dep.status}`">{{ dep.status }}</span>
            </div>
            <p class="text-xs text-gray-500 capitalize">
              {{ dep.dependant_relationship.replace(/_/g, ' ') }} · Code: {{ dep.dependant_code }}
            </p>
            <p class="text-xs text-gray-500 font-mono">
              {{ dep.id_number || 'No ID' }} · DOB: {{ formatDate(dep.date_of_birth) }}
            </p>
          </div>
        </div>
        
        <!-- Right: Actions -->
        <div class="flex items-center space-x-2 ml-4">
          <button
            @click="startEditDependant(dep)"
            class="text-sm text-primary-600 hover:text-primary-800 font-medium"
          >
            Edit
          </button>
          <button
            @click="confirmDeleteDependant(dep)"
            class="text-sm text-red-600 hover:text-red-800 font-medium"
          >
            Remove
          </button>
        </div>
      </div>
    </div>
    
    <!-- Edit Mode -->
    <form v-else @submit.prevent="saveDependant(dep.id)" class="p-4 bg-gray-50">
      <div class="grid grid-cols-2 gap-3 mb-4">
        <div>
          <label class="form-label text-xs">First Name *</label>
          <input v-model="editingDependantData.first_name" type="text" required class="form-input text-sm" />
        </div>
        <div>
          <label class="form-label text-xs">Surname *</label>
          <input v-model="editingDependantData.surname" type="text" required class="form-input text-sm" />
        </div>
        <div>
          <label class="form-label text-xs">Relationship *</label>
          <select v-model="editingDependantData.dependant_relationship" required class="form-input text-sm">
            <option value="spouse">Spouse</option>
            <option value="life_partner">Life Partner</option>
            <option value="child">Child</option>
            <option value="student">Student</option>
            <option value="adult_dependant">Adult Dependant</option>
            <option value="disabled_dependant">Disabled Dependant</option>
          </select>
        </div>
        <div>
          <label class="form-label text-xs">Gender *</label>
          <select v-model="editingDependantData.gender" required class="form-input text-sm">
            <option value="male">Male</option>
            <option value="female">Female</option>
          </select>
        </div>
        <div>
          <label class="form-label text-xs">Date of Birth *</label>
          <input v-model="editingDependantData.date_of_birth" type="date" required class="form-input text-sm" />
        </div>
        <div>
          <label class="form-label text-xs">SA ID Number</label>
          <input v-model="editingDependantData.id_number" type="text" maxlength="13" class="form-input text-sm font-mono" />
        </div>
        <div>
          <label class="form-label text-xs">Status *</label>
          <select v-model="editingDependantData.status" required class="form-input text-sm">
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
        <div>
          <label class="form-label text-xs">Dependant Code *</label>
          <input v-model="editingDependantData.dependant_code" type="text" required class="form-input text-sm font-mono" />
        </div>
      </div>
      <div class="flex justify-end space-x-2 pt-3 border-t border-gray-200">
        <button type="button" @click="cancelEditDependant" class="btn-secondary text-sm">Cancel</button>
        <button type="submit" :disabled="saving" class="btn-primary text-sm">
          {{ saving ? 'Saving...' : 'Save Changes' }}
        </button>
      </div>
    </form>
  </div>
</div>
```

#### 3.2 Add CSS for btn-danger

Ensure the danger button style exists in your CSS (likely in [`main.css`](../../src/assets/main.css:1)):

```css
.btn-danger {
  @apply px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 
         focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 
         disabled:opacity-50 disabled:cursor-not-allowed transition-colors;
}
```

### Phase 4: Optional - Keep DependantDetailView for Advanced Features

The separate [`DependantDetailView.vue`](../../src/views/DependantDetailView.vue:1) can be retained for:
- Viewing dependant-specific claims history
- Viewing dependant-specific authorisations
- Viewing dependant-specific CDL registrations
- Deep-dive analytics

Add a "View Details" link in the dependant card that navigates to the detail view for these advanced features.

## Testing Checklist

### Backend Testing
- [ ] Test DELETE endpoint returns 204 on success
- [ ] Test DELETE endpoint returns 404 for non-existent dependant
- [ ] Test DELETE endpoint verifies member ownership
- [ ] Test soft delete sets status to 'cancelled'
- [ ] Test soft delete sets effective_to to current date
- [ ] Test DELETE endpoint requires authentication

### Frontend Testing
- [ ] Test "Add Dependant" modal creates new dependant
- [ ] Test inline edit mode displays all fields correctly
- [ ] Test inline edit saves changes successfully
- [ ] Test inline edit cancel discards changes
- [ ] Test delete confirmation modal appears
- [ ] Test delete removes dependant from list
- [ ] Test delete updates backend
- [ ] Test error handling for failed operations
- [ ] Test UI remains responsive during save/delete operations
- [ ] Test dependants list refreshes after operations

### Integration Testing
- [ ] Test full CRUD cycle: Create → Read → Update → Delete
- [ ] Test multiple dependants can be managed
- [ ] Test dependant codes remain unique
- [ ] Test contribution calculations update when dependants change
- [ ] Test claims/authorisations still reference dependants correctly

## Migration Notes

### Breaking Changes
None - this is purely additive functionality.

### Backward Compatibility
- Existing DependantDetailView remains functional
- All existing API endpoints unchanged
- New DELETE endpoint is optional (existing code doesn't rely on it)

### Deployment Steps
1. Deploy backend changes (add DELETE endpoint)
2. Test DELETE endpoint in staging
3. Deploy frontend changes
4. Test full CRUD flow in staging
5. Deploy to production

## Benefits

### User Experience
- ✅ Faster workflow - no page navigation required
- ✅ Reduced clicks - edit/delete in place
- ✅ Better context - see member and dependants together
- ✅ Clearer relationships - all family members visible at once

### Technical
- ✅ Leverages existing backend infrastructure
- ✅ Minimal code changes required
- ✅ Maintains data integrity with soft deletes
- ✅ Preserves audit trail
- ✅ No database schema changes needed

### Business
- ✅ Improved admin efficiency
- ✅ Reduced training time for new users
- ✅ Fewer support tickets for "how to edit dependants"
- ✅ Better data quality through easier maintenance

## Architecture Diagram

```mermaid
graph TB
    subgraph Frontend["Frontend - MemberDetailView.vue"]
        A[Dependants Tab] --> B[Dependant List]
        B --> C[Add Button]
        B --> D[Dependant Card]
        D --> E[View Mode]
        D --> F[Edit Mode]
        E --> G[Edit Button]
        E --> H[Delete Button]
        F --> I[Save Button]
        F --> J[Cancel Button]
        C --> K[Add Modal]
    end
    
    subgraph Backend["Backend - /members/{id}/dependants"]
        L[GET List]
        M[POST Create]
        N[PATCH Update]
        O[DELETE Remove]
    end
    
    subgraph Database["Database - dependants table"]
        P[(Dependant Records)]
    end
    
    B -->|Fetch| L
    K -->|Create| M
    I -->|Update| N
    H -->|Delete| O
    
    L --> P
    M --> P
    N --> P
    O --> P
    
    style A fill:#e1f5ff
    style D fill:#fff4e1
    style P fill:#f0f0f0
```

## File Changes Summary

### Backend Changes
| File | Change Type | Description |
|------|-------------|-------------|
| `app/routers/members.py` | Add | New DELETE endpoint for dependants |

### Frontend Changes
| File | Change Type | Description |
|------|-------------|-------------|
| `src/views/MemberDetailView.vue` | Modify | Enhanced dependants tab with inline edit/delete |
| `src/assets/main.css` | Add | btn-danger style (if not exists) |

### No Changes Required
- Database schema (uses existing fields)
- Models (existing Dependant model sufficient)
- Schemas (existing schemas sufficient)
- API client (uses existing api.js utilities)

## Success Criteria

✅ Users can add dependants without leaving Member Detail page
✅ Users can edit dependants inline without navigation
✅ Users can remove dependants with confirmation
✅ All changes persist to backend correctly
✅ UI provides clear feedback for all operations
✅ Error states are handled gracefully
✅ No regression in existing functionality
✅ Performance remains acceptable with multiple dependants

## Future Enhancements

### Phase 2 (Future)
- Bulk import dependants from CSV
- Dependant validation rules (e.g., age limits for children)
- Automatic dependant code generation
- Dependant relationship validation (e.g., only one spouse)
- Dependant history tracking (status changes over time)

### Phase 3 (Future)
- Dependant photo upload
- Dependant document management
- Dependant communication preferences
- Dependant emergency contacts
