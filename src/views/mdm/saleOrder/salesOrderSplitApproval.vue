<template>
  <div class="app-container">
    <el-form :model="queryParams" ref="queryForm" size="small" :inline="true" v-show="showSearch" label-width="68px">
      <el-form-item>
        <el-button type="primary" icon="Search" @click="getList">查询</el-button>
        <el-button icon="Refresh" @click="resetQuery">重置</el-button>
      </el-form-item>
    </el-form>

    <el-table v-loading="loading" :data="taskList" @selection-change="handleSelectionChange">
      <el-table-column type="expand">
        <template #default="props">
          <el-table :data="props.row.productionOrderList" style="width: 100%">
            <el-table-column label="规格型号" prop="specificationModel" />
            <el-table-column label="重量(kg)" prop="weightKg" />
            <el-table-column label="交货日期" prop="deliveryDate" />
            <el-table-column label="生产日期" prop="productionDate" />
            <el-table-column label="是否优先" prop="isPriority" />
            <el-table-column label="是否紧急" prop="isUrgent" />
            <el-table-column label="是否已生产" prop="isProduced" />
          </el-table>
        </template>
      </el-table-column>
      <el-table-column label="任务号" align="center" prop="taskId" />
      <el-table-column label="客户名称" align="center">
        <template #default="scope">
          {{ scope.row.saleOrder.customerName }}
        </template>
      </el-table-column>
      <el-table-column label="规格型号" align="center">
        <template #default="scope">
          {{ scope.row.saleOrder.specificationModel }}
        </template>
      </el-table-column>
      <el-table-column label="总重量(kg)" align="center">
        <template #default="scope">
          {{ scope.row.saleOrder.totalWeightKg }}
        </template>
      </el-table-column>
      <el-table-column label="交货日期" align="center">
        <template #default="scope">
          {{ scope.row.saleOrder.totalDeliveryDate }}
        </template>
      </el-table-column>
      <el-table-column label="生产订单数量" align="center">
        <template #default="scope">
          {{ scope.row.productionOrderList.length }}
        </template>
      </el-table-column>
      <el-table-column label="操作" align="center" class-name="small-padding fixed-width">
        <template #default="scope">
          <el-button size="mini" type="success" icon="Check" @click="handleAudit(scope.row, true)">通过</el-button>
          <el-button size="mini" type="danger" icon="Close" @click="handleAudit(scope.row, false)">驳回</el-button>
        </template>
      </el-table-column>
    </el-table>

    <pagination
      v-show="total>0"
      :total="total"
      v-model:page="queryParams.pageNum"
      v-model:limit="queryParams.pageSize"
      @pagination="getList"
    />
  </div>
</template>

<script setup>
import { querySplitTasksToAudit, confirmSplit } from '@/api/mdm/saleOrder'

const { proxy } = getCurrentInstance()

const taskList = ref([])
const loading = ref(true)
const showSearch = ref(true)
const total = ref(0)
const queryParams = reactive({
  pageNum: 1,
  pageSize: 10
})

/** 查询任务列表 */
function getList() {
  loading.value = true
  querySplitTasksToAudit(queryParams).then(response => {
    // 假设 API 返回数组或 { rows, total }
    if (Array.isArray(response)) {
      taskList.value = response
      total.value = response.length
    } else if (response.rows) {
      taskList.value = response.rows
      total.value = response.total
    } else if (response.data) {
      taskList.value = response.data
      total.value = response.total || response.data.length
    } else {
      taskList.value = []
      total.value = 0
    }
    loading.value = false
  }).catch(() => {
    loading.value = false
  })
}

/** 重置按钮操作 */
function resetQuery() {
  proxy.resetForm('queryForm')
  handleQuery()
}

/** 审核操作 */
function handleAudit(row, auditResult) {
  const message = auditResult ? '确定通过该拆分审核吗？' : '确定驳回该拆分审核吗？'
  proxy.$modal.confirm(message).then(() => {
    return confirmSplit(row.taskId, auditResult)
  }).then(() => {
    proxy.$modal.msgSuccess('审核成功')
    getList()
  }).catch(() => {})
}

/** 多选框选中数据 */
function handleSelectionChange(selection) {
  // 可选：处理选中数据
}

onMounted(() => {
  getList()
})
</script>
