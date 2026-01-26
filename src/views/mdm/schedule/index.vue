<template>
  <div class="app-container">
    <!-- 订单基本信息 -->
    <el-card class="box-card" shadow="never">
      <template #header>
        <div class="card-header">
          <span>销售订单信息</span>
        </div>
      </template>
      <el-descriptions :column="3" border>
        <el-descriptions-item label="销售订单号">{{ saleOrder.id }}</el-descriptions-item>
        <el-descriptions-item label="下单日期">{{ parseTime(saleOrder.orderDate, '{y}-{m}-{d}') }}</el-descriptions-item>
        <el-descriptions-item label="客户名称">
          <dict-tag :options="customer_name" :value="saleOrder.customerName"/>
        </el-descriptions-item>
        <el-descriptions-item label="产品类别">
          <dict-tag :options="product_category" :value="saleOrder.productCategory"/>
        </el-descriptions-item>
        <el-descriptions-item label="规格型号">
          <dict-tag :options="specification_model" :value="saleOrder.specificationModel"/>
        </el-descriptions-item>
        <el-descriptions-item label="是否加急">
          <dict-tag :options="sys_yes_no" :value="saleOrder.isUrgent"/>
        </el-descriptions-item>
        <el-descriptions-item label="总交期">{{ parseTime(saleOrder.totalDeliveryDate, '{y}-{m}-{d}') }}</el-descriptions-item>
        <el-descriptions-item label="订单总重量">{{ saleOrder.totalWeightKg }} KG</el-descriptions-item>
        <el-descriptions-item label="订单金额">¥{{ saleOrder.amount }}</el-descriptions-item>
      </el-descriptions>
    </el-card>

    <!-- 生产订单拆分 -->
    <el-card class="box-card mt-20" shadow="never">
      <template #header>
        <div class="card-header">
          <span>生产订单拆分</span>
          <div>
            <el-button type="primary" plain icon="Plus" @click="splitOrder">拆分订单</el-button>
            <el-button type="success" plain icon="Check" @click="submitSchedule" :disabled="productionOrders.length === 0">提交排产</el-button>
            <el-button icon="Close" @click="cancel">取消</el-button>
          </div>
        </div>
      </template>

      <el-table :data="productionOrders" style="width: 100%" v-loading="loading">
        <el-table-column label="序号" type="index" width="60" align="center"/>
        <el-table-column label="重量(KG)" prop="weightKg" width="150" align="center">
          <template #default="scope">
            <el-input-number
                v-model="scope.row.weightKg"
                :min="0.01"
                :max="calculateMaxWeight(scope.$index)"
                :precision="2"
                :step="0.1"
                controls-position="right"
                size="small"
                @change="updateWeights"
            />
          </template>
        </el-table-column>
        <!-- 交期：仅保留必填视觉提示 -->
        <el-table-column label="交期" prop="deliveryDate" width="200" align="center">
          <template #label>
            <span>
              交期
              <span style="color: #f56c6c; margin-left: 2px;">*</span>
            </span>
          </template>
          <template #default="scope">
            <el-date-picker
                v-model="scope.row.deliveryDate"
                type="date"
                value-format="YYYY-MM-DD"
                placeholder="选择交期"
                size="small"
                style="width: 100%"
                :class="{ 'el-input--error': !scope.row.deliveryDate && scope.row.isEdited }"
            />
          </template>
        </el-table-column>
        <el-table-column label="是否优先生产" prop="isPriority" width="150" align="center">
          <template #default="scope">
            <el-select v-model="scope.row.isPriority" placeholder="请选择" size="small" style="width: 100%">
              <el-option
                  v-for="dict in sys_yes_no"
                  :key="dict.value"
                  :label="dict.label"
                  :value="dict.value"
              />
            </el-select>
          </template>
        </el-table-column>
        <!-- 生产日期：仅保留必填视觉提示 -->
        <el-table-column label="生产日期" prop="productionDate" width="200" align="center">
          <template #label>
            <span>
              生产日期
              <span style="color: #f56c6c; margin-left: 2px;">*</span>
            </span>
          </template>
          <template #default="scope">
            <el-date-picker
                v-model="scope.row.productionDate"
                type="date"
                value-format="YYYY-MM-DD"
                placeholder="选择生产日期"
                size="small"
                style="width: 100%"
                :disabled="scope.row.isProduced === 'Y'"
                :class="{ 'el-input--error': !scope.row.productionDate && scope.row.isEdited }"
            />
          </template>
        </el-table-column>
        <el-table-column label="是否已生产" prop="isProduced" width="150" align="center">
          <template #default="scope">
            <el-select v-model="scope.row.isProduced" placeholder="请选择" size="small" style="width: 100%"
                       @change="handleIsProducedChange(scope.row)">
              <el-option
                  v-for="dict in sys_yes_no"
                  :key="dict.value"
                  :label="dict.label"
                  :value="dict.value"
              />
            </el-select>
          </template>
        </el-table-column>
        <el-table-column label="是否加急" prop="isUrgent" width="120" align="center">
          <template #default="scope">
            <el-select v-model="scope.row.isUrgent" placeholder="请选择" size="small" style="width: 100%">
              <el-option
                  v-for="dict in sys_yes_no"
                  :key="dict.value"
                  :label="dict.label"
                  :value="dict.value"
              />
            </el-select>
          </template>
        </el-table-column>
        <el-table-column label="备注" prop="remark" align="center">
          <template #default="scope">
            <el-input
                v-model="scope.row.remark"
                placeholder="请输入备注"
                size="small"
                type="textarea"
                :rows="1"
            />
          </template>
        </el-table-column>
        <el-table-column label="操作" width="120" align="center" fixed="right">
          <template #default="scope">
            <el-button
                link
                type="danger"
                icon="Delete"
                @click="removeOrder(scope.$index)"
                :disabled="productionOrders.length <= 1"
            >删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 统计信息 -->
      <div class="statistics mt-20">
        <el-row :gutter="20">
          <el-col :span="6">
            <div class="stat-item">
              <span class="stat-label">已拆分订单数：</span>
              <span class="stat-value">{{ productionOrders.length }}</span>
            </div>
          </el-col>
          <el-col :span="6">
            <div class="stat-item">
              <span class="stat-label">总重量：</span>
              <span class="stat-value">{{ totalWeight }} KG</span>
            </div>
          </el-col>
          <el-col :span="6">
            <div class="stat-item">
              <span class="stat-label">原始总重量：</span>
              <span class="stat-value">{{ saleOrder.totalWeightKg }} KG</span>
            </div>
          </el-col>
          <el-col :span="6">
            <div class="stat-item">
              <span class="stat-label">剩余重量：</span>
              <span class="stat-value" :class="{ 'text-danger': remainingWeight < 0 }">
                {{ remainingWeight.toFixed(2) }} KG
              </span>
            </div>
          </el-col>
        </el-row>
      </div>

      <!-- 警告信息 -->
      <el-alert
          v-if="remainingWeight !== 0"
          :title="`重量${remainingWeight > 0 ? '不足' : '超出'} ${Math.abs(remainingWeight).toFixed(2)} KG`"
          :type="remainingWeight > 0 ? 'warning' : 'error'"
          :closable="false"
          show-icon
          class="mt-20"
      >
        <template #default>
          <span v-if="remainingWeight > 0">请增加各子订单的重量</span>
          <span v-else>请减少各子订单的重量</span>
        </template>
      </el-alert>
    </el-card>
  </div>
</template>

<script setup name="ScheduleOrder">
import {ref, computed, onMounted, getCurrentInstance} from 'vue';
import {useRoute, useRouter} from 'vue-router';
import {getToken} from "@/utils/auth.js";
import {getSaleOrder} from "@/api/mdm/saleOrder";
import {batchAddProductionOrder} from "@/api/mdm/productionOrder";
import {updateSaleOrderScheduleStatus} from "@/api/mdm/saleOrder";

const route = useRoute();
const router = useRouter();
const {proxy} = getCurrentInstance();

const {
  customer_name,
  product_category,
  specification_model,
  sys_yes_no
} = proxy.useDict('customer_name', 'product_category', 'specification_model', 'sys_yes_no');

// 销售订单数据
const saleOrder = ref({
  id: null,
  orderDate: null,
  isUrgent: null,
  customerName: null,
  specificationModel: null,
  totalWeightKg: 0,
  totalDeliveryDate: null,
  amount: 0,
  remark: '',
  productCategory: null,
  isScheduled: 'N'
});

// 生产订单列表
const productionOrders = ref([]);
const loading = ref(false);

// 初始化生产订单
const initProductionOrder = () => {
  return {
    saleId: saleOrder.value.id,
    orderDate: saleOrder.value.orderDate,
    customerName: saleOrder.value.customerName,
    productCategory: saleOrder.value.productCategory,
    specificationModel: saleOrder.value.specificationModel,
    isUrgent: saleOrder.value.isUrgent,
    weightKg: 0,
    deliveryDate: null, // 移除默认值
    isPriority: 'N',
    isProduced: 'N',
    productionDate: null,
    remark: '',
    createBy: null,
    createTime: null,
    isEdited: false // 仅用于空值红色边框
  };
};

// 加载销售订单数据
const loadSaleOrder = async () => {
  try {
    loading.value = true;

    // 尝试多种方式获取ID
    let saleOrderId = null;
    if (route.query && route.query.id) {
      saleOrderId = route.query.id;
    } else if (route.params && route.params.id) {
      saleOrderId = route.params.id;
    } else {
      const url = new URL(window.location.href);
      saleOrderId = url.searchParams.get('id');
    }
    if (!saleOrderId) {
      const pathParts = route.path.split('/');
      const lastPart = pathParts[pathParts.length - 1];
      if (lastPart && !isNaN(parseInt(lastPart))) {
        saleOrderId = lastPart;
      }
    }

    if (!saleOrderId) {
      proxy.$modal.msgError(`销售订单ID不存在，请检查URL`);
      router.back();
      return;
    }

    const response = await getSaleOrder(saleOrderId);
    if (response.code !== 200) {
      proxy.$modal.msgError(`API返回错误: ${response.msg || '未知错误'}`);
      router.back();
      return;
    }

    saleOrder.value = response.data;
    if (!saleOrder.value || !saleOrder.value.id) {
      proxy.$modal.msgError('销售订单数据无效');
      router.back();
      return;
    }
    
    // 初始化一个生产订单
    const order = initProductionOrder();
    order.weightKg = parseFloat(saleOrder.value.totalWeightKg) || 0;
    productionOrders.value = [order];

    
  } catch (error) {
    console.error('加载销售订单失败:', error);
    proxy.$modal.msgError('加载销售订单失败: ' + (error.message || '未知错误'));
    router.back();
  } finally {
    loading.value = false;
  }
};

// 拆分订单
const splitOrder = () => {
  const currentCount = productionOrders.value.length;
  const newCount = currentCount + 1;
  
  productionOrders.value.forEach(order => {
    order.weightKg = 0;
    order.isEdited = false;
    order.saleId = saleOrder.value.id;
  });
  
  const newOrders = [];
  const averageWeight = saleOrder.value.totalWeightKg / newCount;
  
  for (let i = 0; i < newCount; i++) {
    const order = initProductionOrder();
    order.weightKg = parseFloat(averageWeight.toFixed(2));
    newOrders.push(order);
  }
  
  productionOrders.value = newOrders;
};

// 删除订单
const removeOrder = (index) => {
  if (productionOrders.value.length <= 1) {
    proxy.$modal.msgWarning('至少需要保留一个生产订单');
    return;
  }

  productionOrders.value.splice(index, 1);
  redistributeWeights();
};

// 重新分配重量
const redistributeWeights = () => {
  const averageWeight = saleOrder.value.totalWeightKg / productionOrders.value.length;
  productionOrders.value.forEach(order => {
    order.weightKg = parseFloat(averageWeight.toFixed(2));
  });
};

// 更新重量时重新计算
const updateWeights = () => {};

// 计算当前订单的最大允许重量
const calculateMaxWeight = (index) => {
  const otherOrdersWeight = productionOrders.value.reduce((sum, order, i) => {
    return i === index ? sum : sum + (order.weightKg || 0);
  }, 0);
  return saleOrder.value.totalWeightKg - otherOrdersWeight;
};

// 处理是否已生产变更
const handleIsProducedChange = (row) => {
  row.isEdited = true;
  if (row.isProduced === 'Y') {
    const today = new Date();
    row.productionDate = today.toISOString().split('T')[0];
  } else {
    row.productionDate = null;
  }
};

// 计算总重量
const totalWeight = computed(() => {
  return productionOrders.value.reduce((sum, order) => {
    return sum + (order.weightKg || 0);
  }, 0);
});

// 计算剩余重量
const remainingWeight = computed(() => {
  return parseFloat((saleOrder.value.totalWeightKg - totalWeight.value).toFixed(2));
});

// 提交排产（仅做基础空值提示，核心校验移到后端）
const submitSchedule = async () => {
  try {
    // 1. 重量校验（保留原有逻辑）
    if (remainingWeight.value !== 0) {
      proxy.$modal.msgError(`总重量不匹配，${remainingWeight.value > 0 ? '缺少' : '超出'} ${Math.abs(remainingWeight.value)} KG`);
      return;
    }

    // 2. 前端仅做必填项空值提示（不做业务规则校验）
    let hasEmpty = false;
    for (const [index, order] of productionOrders.value.entries()) {
      order.isEdited = true;
      if (!order.deliveryDate) {
        proxy.$modal.msgError(`第${index + 1}行：交期为必填项，请选择`);
        hasEmpty = true;
        break;
      }
      if (!order.productionDate) {
        proxy.$modal.msgError(`第${index + 1}行：生产日期为必填项，请选择`);
        hasEmpty = true;
        break;
      }
    }
    if (hasEmpty) return;

    loading.value = true;

    // 提交数据到后端（后端做核心业务规则校验）
    const productionPromise = batchAddProductionOrder(productionOrders.value);
    const schedulePromise = updateSaleOrderScheduleStatus(saleOrder.value);
    await Promise.all([productionPromise, schedulePromise]);

    proxy.$modal.msgSuccess('排产成功');
    router.back();
  } catch (error) {
    // 捕获后端返回的校验错误提示
    proxy.$modal.msgError(error.response?.data?.msg || '排产失败');
    console.error(error);
  } finally {
    loading.value = false;
  }
};

// 取消排产
const cancel = () => {
  router.back();
};

// 页面加载
onMounted(() => {
  loadSaleOrder();
});
</script>

<style scoped>
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.mt-20 {
  margin-top: 20px;
}

.statistics {
  padding: 20px;
  background-color: #f5f7fa;
  border-radius: 4px;
}

.stat-item {
  display: flex;
  align-items: center;
  font-size: 14px;
}

.stat-label {
  color: #606266;
  margin-right: 8px;
}

.stat-value {
  font-weight: bold;
  color: #409eff;
}

.text-danger {
  color: #f56c6c;
}

.el-alert {
  margin-top: 20px;
}

:deep(.el-descriptions__body) {
  background-color: transparent;
}

:deep(.el-card__header) {
  border-bottom: 1px solid #ebeef5;
  background-color: #f5f7fa;
}

/* 必填项空值红色边框 */
:deep(.el-input--error .el-input__inner) {
  border-color: #f56c6c !important;
}
:deep(.el-input--error .el-input__placeholder) {
  color: #f56c6c !important;
}
</style>