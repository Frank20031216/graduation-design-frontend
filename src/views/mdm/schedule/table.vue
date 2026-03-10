<template>
  <div class="app-container">
    <el-card shadow="never" class="mb-20">
      <template #header>
        <div class="card-header">
          <span>生产排程图</span>
          <div>
            <el-date-picker
                v-model="dateRange"
                type="daterange"
                range-separator="至"
                start-placeholder="开始日期"
                end-placeholder="结束日期"
                value-format="YYYY-MM-DD"
                @change="handleDateChange"
                size="small"
                style="width: 240px; margin-right: 10px;"
            />
            <el-button type="primary" icon="Refresh" @click="refreshData" size="small">刷新</el-button>
          </div>
        </div>
      </template>
      
      <!-- 筛选条件 -->
      <el-form :model="queryParams" ref="queryRef" :inline="true" class="mb-20">
        <el-form-item label="产品类别" prop="productCategory">
          <el-select v-model="queryParams.productCategory" placeholder="请选择产品类别" clearable size="small">
            <el-option
                v-for="dict in product_category"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="客户名称" prop="customerName">
          <el-select v-model="queryParams.customerName" placeholder="请选择客户名称" clearable size="small">
            <el-option
                v-for="dict in customer_name"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="状态" prop="isProduced">
          <el-select v-model="queryParams.isProduced" placeholder="请选择生产状态" clearable size="small">
            <el-option label="未生产" value="N"/>
            <el-option label="已生产" value="Y"/>
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" icon="Search" @click="handleQuery" size="small">搜索</el-button>
          <el-button icon="Refresh" @click="resetQuery" size="small">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 甘特图容器 -->
    <div class="gantt-container">
      <!-- 左侧：任务列表 -->
      <div class="gantt-sidebar">
        <div class="sidebar-header">
          <div class="header-cell task-info">生产任务</div>
          <div class="header-cell weight">重量(KG)</div>
          <div class="header-cell status">状态</div>
        </div>
        <div class="sidebar-content">
          <div 
              v-for="order in filteredOrders" 
              :key="order.id" 
              class="task-row"
              :class="{ 
                'urgent': order.isUrgent === 'Y',
                'priority': order.isPriority === 'Y',
                'produced': order.isProduced === 'Y',
                'selected': selectedOrderId === order.id
              }"
              @click="selectOrder(order)"
          >
            <div class="task-info">
              <div class="task-name">
                <span class="order-id">#{{ order.id }}</span>
                <span class="customer">{{ getCustomerName(order.customerName) }}</span>
              </div>
              <div class="task-detail">
                <span class="product">{{ getProductCategory(order.productCategory) }}</span>
                <el-tag 
                    v-if="order.isUrgent === 'Y'" 
                    size="mini" 
                    type="danger"
                    class="tag"
                >加急</el-tag>
                <el-tag 
                    v-if="order.isPriority === 'Y'" 
                    size="mini" 
                    type="warning"
                    class="tag"
                >优先</el-tag>
              </div>
            </div>
            <div class="weight">{{ order.weightKg }}</div>
            <div class="status">
              <el-tag 
                  :type="order.isProduced === 'Y' ? 'success' : 'info'" 
                  size="small"
              >
                {{ order.isProduced === 'Y' ? '已生产' : '待生产' }}
              </el-tag>
            </div>
          </div>
        </div>
      </div>

      <!-- 右侧：时间轴 -->
      <div class="gantt-timeline">
        <!-- 时间轴头部 -->
        <div class="timeline-header-wrapper" ref="timelineHeader">
          <div class="timeline-header">
            <div 
                v-for="date in timelineDates" 
                :key="date.date"
                class="timeline-date"
                :class="{ 'today': isToday(date.date), 'weekend': isWeekend(date.date) }"
            >
              {{ date.display }}
            </div>
          </div>
        </div>

        <!-- 甘特图内容 -->
        <div class="timeline-content" ref="timelineContent" @scroll="handleContentScroll">
          <div 
              v-for="order in filteredOrders" 
              :key="order.id" 
              class="gantt-row"
          >
            <div class="gantt-row-bg">
              <div 
                  v-for="date in timelineDates" 
                  :key="date.date"
                  class="gantt-day-cell"
                  :class="{ 
                    'today': isToday(date.date), 
                    'weekend': isWeekend(date.date),
                    'past': isPastDate(date.date)
                  }"
              ></div>
            </div>
            
            <!-- 生产任务条 -->
            <div 
                v-if="order.productionDate"
                class="gantt-task"
                :style="getTaskStyle(order)"
                :class="getTaskClass(order)"
                @click="selectOrder(order)"
                @mouseenter="showTaskTooltip(order, $event)"
                @mouseleave="hideTaskTooltip"
            >
              <div class="task-bar-content">
                <span class="task-bar-text">
                  {{ getProductCategory(order.productCategory) }}
                  {{ order.weightKg }}KG
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 任务详情面板 -->
    <el-card shadow="never" class="mt-20" v-if="selectedOrder">
      <template #header>
        <div class="card-header">
          <span>订单详情</span>
          <div>
            <el-button type="primary" size="small" @click="editOrder">编辑</el-button>
            <el-button type="success" size="small" @click="markAsProduced" v-if="selectedOrder.isProduced === 'N'">
              标记为已生产
            </el-button>
          </div>
        </div>
      </template>
      
      <el-descriptions :column="3" border>
        <el-descriptions-item label="订单编号">{{ selectedOrder.id }}</el-descriptions-item>
        <el-descriptions-item label="销售订单号">{{ selectedOrder.saleId }}</el-descriptions-item>
        <el-descriptions-item label="下单日期">{{ parseTime(selectedOrder.orderDate, '{y}-{m}-{d}') }}</el-descriptions-item>
        <el-descriptions-item label="客户名称">
          <dict-tag :options="customer_name" :value="selectedOrder.customerName"/>
        </el-descriptions-item>
        <el-descriptions-item label="产品类别">
          <dict-tag :options="product_category" :value="selectedOrder.productCategory"/>
        </el-descriptions-item>
        <el-descriptions-item label="规格型号">
          <dict-tag :options="specification_model" :value="selectedOrder.specificationModel"/>
        </el-descriptions-item>
        <el-descriptions-item label="重量">{{ selectedOrder.weightKg }} KG</el-descriptions-item>
        <el-descriptions-item label="交期">{{ parseTime(selectedOrder.deliveryDate, '{y}-{m}-{d}') }}</el-descriptions-item>
        <el-descriptions-item label="生产日期">{{ parseTime(selectedOrder.productionDate, '{y}-{m}-{d}') }}</el-descriptions-item>
        <el-descriptions-item label="是否加急">
          <dict-tag :options="sys_yes_no" :value="selectedOrder.isUrgent"/>
        </el-descriptions-item>
        <el-descriptions-item label="是否优先">
          <dict-tag :options="sys_yes_no" :value="selectedOrder.isPriority"/>
        </el-descriptions-item>
        <el-descriptions-item label="是否已生产">
          <dict-tag :options="sys_yes_no" :value="selectedOrder.isProduced"/>
        </el-descriptions-item>
        <el-descriptions-item label="备注" :span="3">{{ selectedOrder.remark || '无' }}</el-descriptions-item>
      </el-descriptions>
    </el-card>

    <!-- 统计数据 -->
    <el-card shadow="never" class="mt-20">
      <template #header>
        <div class="card-header">
          <span>生产统计</span>
        </div>
      </template>
      <el-row :gutter="20">
        <el-col :span="6">
          <div class="stat-card">
            <div class="stat-title">总订单数</div>
            <div class="stat-value">{{ filteredOrders.length }}</div>
          </div>
        </el-col>
        <el-col :span="6">
          <div class="stat-card">
            <div class="stat-title">总重量</div>
            <div class="stat-value">{{ totalWeight }} KG</div>
          </div>
        </el-col>
        <el-col :span="6">
          <div class="stat-card">
            <div class="stat-title">待生产</div>
            <div class="stat-value">{{ pendingOrders }}</div>
          </div>
        </el-col>
        <el-col :span="6">
          <div class="stat-card">
            <div class="stat-title">已生产</div>
            <div class="stat-value">{{ producedOrders }}</div>
          </div>
        </el-col>
      </el-row>
      
      <el-divider></el-divider>
      
      <el-row :gutter="20">
        <el-col :span="8">
          <div class="stat-card">
            <div class="stat-title">加急订单</div>
            <div class="stat-value urgent-count">{{ urgentOrders }}</div>
          </div>
        </el-col>
        <el-col :span="8">
          <div class="stat-card">
            <div class="stat-title">优先生产</div>
            <div class="stat-value priority-count">{{ priorityOrders }}</div>
          </div>
        </el-col>
        <el-col :span="8">
          <div class="stat-card">
            <div class="stat-title">今日生产</div>
            <div class="stat-value today-count">{{ todayOrders }}</div>
          </div>
        </el-col>
      </el-row>
    </el-card>

    <!-- 工具提示 -->
    <div 
        v-if="tooltipVisible" 
        class="task-tooltip"
        :style="{ left: tooltipLeft + 'px', top: tooltipTop + 'px' }"
    >
      <div class="tooltip-content">
        <div class="tooltip-header">
          <span class="tooltip-title">生产订单 #{{ tooltipOrder?.id }}</span>
          <el-tag 
              v-if="tooltipOrder?.isUrgent === 'Y'" 
              size="mini" 
              type="danger"
          >加急</el-tag>
        </div>
        <div class="tooltip-body">
          <div>客户: {{ getCustomerName(tooltipOrder?.customerName) }}</div>
          <div>产品: {{ getProductCategory(tooltipOrder?.productCategory) }}</div>
          <div>重量: {{ tooltipOrder?.weightKg }} KG</div>
          <div>规格: {{ getSpecificationModel(tooltipOrder?.specificationModel) }}</div>
          <div>生产日期: {{ parseTime(tooltipOrder?.productionDate, '{y}-{m}-{d}') }}</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup name="ProductionGantt">
import { ref, computed, onMounted, onUnmounted, watch, nextTick } from 'vue';
import { useRouter } from 'vue-router';
import { listProductionOrder, updateProductionOrder } from "@/api/mdm/productionOrder";
import { start } from 'nprogress';

const router = useRouter();
const { proxy } = getCurrentInstance();

const {
  customer_name,
  product_category,
  specification_model,
  sys_yes_no
} = proxy.useDict('customer_name', 'product_category', 'specification_model', 'sys_yes_no');

// 数据
const productionOrders = ref([]);
const loading = ref(false);
const dateRange = ref([]);
const selectedOrderId = ref(null);
const tooltipVisible = ref(false);
const tooltipLeft = ref(0);
const tooltipTop = ref(0);
const tooltipOrder = ref(null);
const timelineContent = ref(null);
const timelineHeader = ref(null);


// 查询参数
const queryParams = ref({
  pageNum: 1,
  pageSize: 1000,
  orderDate: null,
  productCategory: null,
  customerName: null,
  specificationModel: null,
  deliveryDate: null,
  isPriority: null,
  isUrgent: null,
  isProduced: null,
  productionDate: null,
  orderByColumn: "productionDate",
  isAsc: "asc"
});

// 初始化日期范围
const initDateRange = () => {
  const today = new Date();
  const startDate = new Date(today);
  startDate.setDate(today.getDate() - 3); // 显示前3天
  const endDate = new Date(today);
  endDate.setDate(today.getDate() + 14); // 显示后14天
  
  dateRange.value = [
    proxy.parseTime(startDate, '{y}-{m}-{d}'),
    proxy.parseTime(endDate, '{y}-{m}-{d}')
  ];
};

// 计算时间轴日期
const timelineDates = computed(() => {
  if (!dateRange.value || dateRange.value.length !== 2) return [];
  
  const start = new Date(dateRange.value[0]);
  const end = new Date(dateRange.value[1]);
  const dates = [];
  
  let currentDate = new Date(start);
  while (currentDate <= end) {
    const dateStr = proxy.parseTime(currentDate, '{y}-{m}-{d}');
    const display = `${currentDate.getMonth() + 1}/${currentDate.getDate()}`;
    const dayOfWeek = ['日', '一', '二', '三', '四', '五', '六'][currentDate.getDay()];
    
    dates.push({
      date: dateStr,
      display: `${display} 周${dayOfWeek}`,
      timestamp: currentDate.getTime()
    });
    
    currentDate.setDate(currentDate.getDate() + 1);
  }
  
  return dates;
});

// 过滤后的订单
const filteredOrders = computed(() => {
  return productionOrders.value.filter(order => {
    // 如果有生产日期，检查是否在时间轴范围内
    if (order.productionDate) {
      const productionDate = new Date(order.productionDate);
      const startDate = new Date(dateRange.value[0]);
      const endDate = new Date(dateRange.value[1]);
      endDate.setDate(endDate.getDate() + 1); // 包含结束日期当天
      
      return productionDate >= startDate && productionDate < endDate;
    }
    
    return false; // 没有生产日期的不显示在甘特图上
  }).sort((a, b) => {
    // 按生产日期排序
    return new Date(a.productionDate) - new Date(b.productionDate);
  });
});

// 选中的订单
const selectedOrder = computed(() => {
  return productionOrders.value.find(order => order.id === selectedOrderId.value);
});

// 统计数据
const totalWeight = computed(() => {
  return filteredOrders.value.reduce((sum, order) => sum + (parseFloat(order.weightKg) || 0), 0).toFixed(2);
});
const pendingOrders = computed(() => productionOrders.value.filter(order => order.isProduced === 'N').length);
const producedOrders = computed(() => productionOrders.value.filter(order => order.isProduced === 'Y').length);
const urgentOrders = computed(() => productionOrders.value.filter(order => order.isUrgent === 'Y').length);
const priorityOrders = computed(() => productionOrders.value.filter(order => order.isPriority === 'Y').length);
const todayOrders = computed(() => {
  const today = proxy.parseTime(new Date(), '{y}-{m}-{d}');
  return filteredOrders.value.filter(order => 
    order.productionDate && proxy.parseTime(order.productionDate, '{y}-{m}-{d}') === today
  ).length;
});

// 获取客户名称
const getCustomerName = (value) => {
  try {
    if (!value) return '-';
    if (!customer_name || !Array.isArray(customer_name)) return value;
    const dict = customer_name.find(item => String(item.value) === String(value));
    return dict ? dict.label : value;
  } catch (error) {
    console.warn('获取客户名称失败:', error);
    return value || '-';
  }
};

// 获取产品类别
const getProductCategory = (value) => {
  try {
    if (!value) return '-';
    if (!product_category || !Array.isArray(product_category)) return value;
    const dict = product_category.find(item => String(item.value) === String(value));
    return dict ? dict.label : value;
  } catch (error) {
    console.warn('获取产品类别失败:', error);
    return value || '-';
  }
};

// 获取规格型号
const getSpecificationModel = (value) => {
  try {
    if (!value) return '-';
    if (!specification_model || !Array.isArray(specification_model)) return value;
    const dict = specification_model.find(item => String(item.value) === String(value));
    return dict ? dict.label : value;
  } catch (error) {
    console.warn('获取规格型号失败:', error);
    return value || '-';
  }
};

// 判断是否是今天
const isToday = (dateString) => {
  const today = new Date();
  const date = new Date(dateString);
  return today.toDateString() === date.toDateString();
};

// 判断是否是周末
const isWeekend = (dateString) => {
  const date = new Date(dateString);
  const day = date.getDay();
  return day === 0 || day === 6;
};

// 判断是否是过去日期
const isPastDate = (dateString) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const date = new Date(dateString);
  return date < today;
};

// 计算任务条样式
const getTaskStyle = (order) => {
  if (!order.productionDate || !timelineDates.value.length) return {};
  
  const startDate = new Date(dateRange.value[0]);
  const taskDate = new Date(order.productionDate);
  
  // 精确到天的日期计算
  const start = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
  const task = new Date(taskDate.getFullYear(), taskDate.getMonth(), taskDate.getDate());
  const dayDiff = Math.floor((task - start) / (1000 * 60 * 60 * 24));
  
  const cellWidth = 100; // 与CSS中的100px保持一致
  
  if (dayDiff < 0 || dayDiff >= timelineDates.value.length) {
    return { display: 'none' };
  }
  
  const left = dayDiff * cellWidth + 5; // 添加5px左边距，使任务条居中
  const width = 90; // 稍微小于单元格宽度，留出边距
  
  return {
    left: `${left}px`,
    width: `${width}px`
  };
};

// 获取任务条类名
const getTaskClass = (order) => {
  const classes = [];
  
  if (order.isUrgent === 'Y') classes.push('urgent-task');
  if (order.isPriority === 'Y') classes.push('priority-task');
  if (order.isProduced === 'Y') classes.push('produced-task');
  
  return classes.join(' ');
};

// 加载生产订单
const loadProductionOrders = async () => {
  try {
    loading.value = true;
    const response = await listProductionOrder(queryParams.value);
    productionOrders.value = response.rows || [];
    
    // 默认选中第一个有生产日期的订单
    if (filteredOrders.value.length > 0 && !selectedOrderId.value) {
      selectedOrderId.value = filteredOrders.value[0].id;
    }
    
    // 数据加载后同步头部宽度
    nextTick(() => {
      syncHeaderWidth();
    });
  } catch (error) {
    console.error('加载生产订单失败:', error);
    proxy.$modal.msgError('加载生产订单失败');
  } finally {
    loading.value = false;
  }
};

// 同步头部宽度
const syncHeaderWidth = () => {
  const contentElement = timelineContent.value;
  const headerElement = timelineHeader.value?.querySelector('.timeline-header');
  
  if (contentElement && headerElement) {
    // 计算内容区域的总宽度
    const cellCount = timelineDates.value.length;
    const cellWidth = 100;
    const totalWidth = cellCount * cellWidth;
    
    // 设置头部相同宽度
    headerElement.style.width = `${totalWidth}px`;
    headerElement.style.minWidth = `${totalWidth}px`;
  }
};

// 处理内容区域滚动
const handleContentScroll = (event) => {
  const contentElement = event.target;
  const headerWrapper = timelineHeader.value;
  
  if (headerWrapper) {
    // 同步水平滚动位置
    headerWrapper.scrollLeft = contentElement.scrollLeft;
  }
};

// 日期改变处理
const handleDateChange = () => {
  if (dateRange.value && dateRange.value.length === 2) {
    queryParams.value.startDate = dateRange.value[0];
    queryParams.value.endDate = dateRange.value[1];
  } else {
    queryParams.value.startDate = null;
    queryParams.value.endDate = null;
  }
  loadProductionOrders();
};

// 搜索处理
const handleQuery = () => {
  loadProductionOrders();
};

// 重置查询
const resetQuery = () => {
  proxy.resetForm("queryRef");
  handleQuery();
};

// 刷新数据
const refreshData = () => {
  loadProductionOrders();
};

// 选择订单
const selectOrder = (order) => {
  selectedOrderId.value = order.id;
  // 滚动到选中行
  setTimeout(() => {
    const element = document.querySelector(`.task-row.selected`);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, 100);
};

// 编辑订单
const editOrder = () => {
  if (selectedOrder.value) {
    router.push({
      path: '/mdm/productionOrder',
      query: { id: selectedOrder.value.id }
    });
  }
};

// 标记为已生产
const markAsProduced = async () => {
  if (!selectedOrder.value) return;
  
  try {
    const orderToUpdate = {
      ...selectedOrder.value,
      isProduced: 'Y'
    };
    
    await updateProductionOrder(orderToUpdate);
    proxy.$modal.msgSuccess('标记为已生产成功');
    loadProductionOrders();
  } catch (error) {
    console.error('更新失败:', error);
    proxy.$modal.msgError('更新失败');
  }
};

// 显示任务工具提示
const showTaskTooltip = (order, event) => {
  tooltipOrder.value = order;
  tooltipLeft.value = event.clientX + 10;
  tooltipTop.value = event.clientY + 10;
  tooltipVisible.value = true;
};

// 隐藏任务工具提示
const hideTaskTooltip = () => {
  tooltipVisible.value = false;
};

// 页面加载
onMounted(() => {
  initDateRange();
  loadProductionOrders();
});

// 监听日期范围变化，重新同步宽度
watch(() => timelineDates.value, () => {
  nextTick(() => {
    syncHeaderWidth();
  });
}, { deep: true });
</script>

<style scoped>
.gantt-container {
  display: flex;
  height: 600px;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  overflow: hidden;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
}

.gantt-sidebar {
  width: 320px;
  flex-shrink: 0;
  border-right: 1px solid #dcdfe6;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  height: 100%;
}

.sidebar-header {
  display: flex;
  background-color: #f5f7fa;
  border-bottom: 1px solid #dcdfe6;
  font-weight: bold;
  color: #303133;
  flex-shrink: 0;
  height: 50px;
}

.header-cell {
  padding: 12px;
  border-right: 1px solid #dcdfe6;
  display: flex;
  align-items: center;
}

.header-cell:last-child {
  border-right: none;
}

.task-info {
  flex: 1;
  min-width: 150px;
}

.weight {
  width: 80px;
  text-align: center;
  justify-content: center;
}

.status {
  width: 90px;
  text-align: center;
  justify-content: center;
}

.sidebar-content {
  flex: 1;
  overflow-y: auto;
  position: relative;
}

.task-row {
  display: flex;
  padding: 10px;
  border-bottom: 1px solid #ebeef5;
  cursor: pointer;
  transition: all 0.3s;
  height: 60px;
  min-height: 60px;
  max-height: 60px;
  align-items: center;
  box-sizing: border-box;
}

.task-row:hover {
  background-color: #f5f7fa;
}

.task-row.selected {
  background-color: #ecf5ff;
  border-left: 3px solid #409eff;
}

.task-row.urgent {
  background-color: #fef0f0;
}

.task-row.priority {
  background-color: #fdf6ec;
}

.task-row.produced {
  opacity: 0.7;
  background-color: #f0f9eb;
}

.task-info {
  flex: 1;
  padding-right: 10px;
}

.task-name {
  display: flex;
  align-items: center;
  margin-bottom: 4px;
}

.order-id {
  font-weight: bold;
  color: #303133;
  margin-right: 8px;
}

.customer {
  font-size: 12px;
  color: #606266;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.task-detail {
  display: flex;
  align-items: center;
  gap: 4px;
}

.product {
  font-size: 12px;
  color: #909399;
  flex-shrink: 0;
}

.tag {
  margin-left: 4px;
}

.weight, .status {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
}

.gantt-timeline {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  position: relative;
}

/* 时间轴头部包装器 */
.timeline-header-wrapper {
  flex-shrink: 0;
  background-color: #f5f7fa;
  border-bottom: 1px solid #dcdfe6;
  overflow-x: auto;
  overflow-y: hidden;
  height: 50px;
}

.timeline-header {
  display: flex;
  min-width: max-content;
  height: 100%;
}

.timeline-date {
  width: 100px !important;
  min-width: 100px !important;
  max-width: 100px !important;
  padding: 12px;
  text-align: center;
  border-right: 1px solid #dcdfe6;
  font-weight: bold;
  color: #303133;
  flex-shrink: 0;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: center;
}

.timeline-date.today {
  background-color: #e6f7ff;
  color: #1890ff;
}

.timeline-date.weekend {
  background-color: #fef0f0;
  color: #f56c6c;
}

/* 内容区域 */
.timeline-content {
  flex: 1;
  overflow-x: auto;
  overflow-y: auto;
  position: relative;
}

.gantt-row {
  height: 60px;
  min-height: 60px;
  max-height: 60px;
  position: relative;
  border-bottom: 1px solid #ebeef5;
  box-sizing: border-box;
}

.gantt-row-bg {
  display: flex;
  height: 100%;
  min-width: max-content;
}

.gantt-day-cell {
  width: 100px !important;
  min-width: 100px !important;
  max-width: 100px !important;
  height: 100%;
  border-right: 1px solid #ebeef5;
  position: relative;
  flex-shrink: 0;
  box-sizing: border-box;
}

.gantt-day-cell.today {
  background-color: #f0f9ff;
}

.gantt-day-cell.weekend {
  background-color: #fef0f0;
}

.gantt-day-cell.past {
  background-color: #fafafa;
  opacity: 0.7;
}

.gantt-task {
  position: absolute;
  top: 10px;
  height: 40px;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.3s;
  overflow: hidden;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  min-width: 80px;
  z-index: 10;
}

.gantt-task:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.15);
  z-index: 20;
}

.urgent-task {
  background: linear-gradient(135deg, #f56c6c, #f78989);
  border-left: 3px solid #f56c6c;
}

.priority-task {
  background: linear-gradient(135deg, #e6a23c, #f3d19e);
  border-left: 3px solid #e6a23c;
}

.produced-task {
  background: linear-gradient(135deg, #67c23a, #95d475);
  border-left: 3px solid #67c23a;
  opacity: 0.9;
}

.gantt-task:not(.urgent-task):not(.priority-task):not(.produced-task) {
  background: linear-gradient(135deg, #409eff, #79bbff);
  border-left: 3px solid #409eff;
}

.task-bar-content {
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 8px;
  color: white;
  font-size: 12px;
  font-weight: 500;
}

.task-bar-text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  text-align: center;
}

.mb-20 {
  margin-bottom: 20px;
}

.mt-20 {
  margin-top: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.stat-card {
  text-align: center;
  padding: 20px;
  border-radius: 4px;
  background-color: #f5f7fa;
  transition: all 0.3s;
}

.stat-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.stat-title {
  font-size: 14px;
  color: #909399;
  margin-bottom: 8px;
}

.stat-value {
  font-size: 24px;
  font-weight: bold;
  color: #303133;
}

.urgent-count {
  color: #f56c6c;
}

.priority-count {
  color: #e6a23c;
}

.today-count {
  color: #67c23a;
}

.task-tooltip {
  position: fixed;
  background-color: white;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  padding: 12px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
  z-index: 2000;
  max-width: 300px;
  pointer-events: none;
}

.tooltip-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
  padding-bottom: 8px;
  border-bottom: 1px solid #ebeef5;
}

.tooltip-title {
  font-weight: bold;
  color: #303133;
}

.tooltip-body div {
  margin-bottom: 4px;
  font-size: 12px;
  color: #606266;
}

/* 滚动条样式 */
::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}

::-webkit-scrollbar-track {
  background: #f1f1f1;
  border-radius: 3px;
}

::-webkit-scrollbar-thumb {
  background: #c1c1c1;
  border-radius: 3px;
}

::-webkit-scrollbar-thumb:hover {
  background: #a8a8a8;
}

/* 隐藏水平滚动条 */
.timeline-header-wrapper::-webkit-scrollbar {
  display: none;
}

.timeline-header-wrapper {
  -ms-overflow-style: none; /* IE and Edge */
  scrollbar-width: none; /* Firefox */
}
</style>