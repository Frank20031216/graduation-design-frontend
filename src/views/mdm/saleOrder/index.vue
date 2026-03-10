<template>
  <div class="app-container">
    <el-form :model="queryParams" ref="queryRef" :inline="true" v-show="showSearch" label-width="80px">
      <el-form-item label="下单日期" prop="orderDate">
        <el-date-picker clearable
                        v-model="queryParams.orderDate"
                        type="date"
                        value-format="YYYY-MM-DD"
                        placeholder="请选择下单日期">
        </el-date-picker>
      </el-form-item>
      <el-form-item label="是否加急" prop="isUrgent">
        <el-select v-model="queryParams.isUrgent" placeholder="请选择是否加急" clearable>
          <el-option
              v-for="dict in sys_yes_no"
              :key="dict.value"
              :label="dict.label"
              :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="排产状态" prop="isScheduled">
        <el-select v-model="queryParams.isScheduled" placeholder="请选择是否已排产" clearable>
          <el-option
              v-for="dict in sys_yes_no"
              :key="dict.value"
              :label="dict.label"
              :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="客户名称" prop="customerName">
        <el-select v-model="queryParams.customerName" placeholder="请选择客户名称" clearable>
          <el-option
              v-for="dict in customer_name"
              :key="dict.value"
              :label="dict.label"
              :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="订单总重量" prop="totalWeightKg">
        <el-input
            v-model="queryParams.totalWeightKg"
            placeholder="请输入订单总重量"
            clearable
            @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item label="总交期" prop="totalDeliveryDate">
        <el-date-picker clearable
                        v-model="queryParams.totalDeliveryDate"
                        type="date"
                        value-format="YYYY-MM-DD"
                        placeholder="请选择总交期">
        </el-date-picker>
      </el-form-item>
      <el-form-item label="订单金额" prop="amount">
        <el-input
            v-model="queryParams.amount"
            placeholder="请输入订单金额"
            clearable
            @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item label="产品类别" prop="productCategory">
        <el-select v-model="queryParams.productCategory" placeholder="请选择产品类别" clearable>
          <el-option
              v-for="dict in product_category"
              :key="dict.value"
              :label="dict.label"
              :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="规格型号" prop="specificationModel">
        <el-select v-model="queryParams.specificationModel" placeholder="请选择规格型号" clearable>
          <el-option
              v-for="dict in specification_model"
              :key="dict.value"
              :label="dict.label"
              :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" icon="Search" @click="handleQuery">搜索</el-button>
        <el-button icon="Refresh" @click="resetQuery">重置</el-button>
      </el-form-item>
    </el-form>

    <el-row :gutter="10" class="mb8">
      <el-col :span="1.5">
        <el-button
            type="primary"
            plain
            icon="Plus"
            @click="handleAdd"
            v-hasPermi="['mdm:saleOrder:add']"
        >新增</el-button>
      </el-col>
      <el-col :span="1.5">
        <el-button
            type="success"
            plain
            icon="Edit"
            :disabled="single"
            @click="handleUpdate"
            v-hasPermi="['mdm:saleOrder:edit']"
        >修改</el-button>
      </el-col>
      <el-col :span="1.5">
        <el-button
            type="danger"
            plain
            icon="Delete"
            :disabled="multiple"
            @click="handleDelete"
            v-hasPermi="['mdm:saleOrder:remove']"
        >删除</el-button>
      </el-col>
      <el-col :span="1.5">
        <el-button
            type="warning"
            plain
            icon="Download"
            @click="handleExport"
            v-hasPermi="['mdm:saleOrder:export']"
        >导出</el-button>
      </el-col>
      
      <!-- 新增：导入按钮 -->
      <el-col :span="1.5">
        <el-button
            type="info"
            plain
            icon="Upload"
            @click="handleImport"
            v-hasPermi="['mdm:saleOrder:import']"
        >导入</el-button>
      </el-col>
      
      <right-toolbar v-model:showSearch="showSearch" @queryTable="getList"></right-toolbar>
    </el-row>

    <el-table v-loading="loading" :data="saleOrderList" @selection-change="handleSelectionChange">
      <el-table-column type="selection" width="55" align="center"/>
      <el-table-column label="销售订单序号" align="center" prop="id"/>
      <el-table-column label="下单日期" align="center" prop="orderDate" width="180">
        <template #default="scope">
          <span>{{ parseTime(scope.row.orderDate, '{y}-{m}-{d}') }}</span>
        </template>
      </el-table-column>
      <el-table-column label="是否加急" align="center" prop="isUrgent">
        <template #default="scope">
          <dict-tag :options="sys_yes_no" :value="scope.row.isUrgent"/>
        </template>
      </el-table-column>
      <el-table-column label="排产状态" align="center" prop="isScheduled">
        <template #default="scope">
          <dict-tag :options="sys_yes_no" :value="scope.row.isScheduled"/>
        </template>
      </el-table-column>
      <el-table-column label="客户名称" align="center" prop="customerName">
        <template #default="scope">
          <dict-tag :options="customer_name" :value="scope.row.customerName"/>
        </template>
      </el-table-column>
      <el-table-column label="规格型号" align="center" prop="specificationModel">
        <template #default="scope">
          <dict-tag :options="specification_model" :value="scope.row.specificationModel"/>
        </template>
      </el-table-column>
      <el-table-column label="产品类别" align="center" prop="productCategory">
        <template #default="scope">
          <dict-tag :options="product_category" :value="scope.row.productCategory"/>
        </template>
      </el-table-column>
      <el-table-column label="订单总重量(KG)" align="center" prop="totalWeightKg"/>
      <el-table-column label="总交期" align="center" prop="totalDeliveryDate" width="180">
        <template #default="scope">
          <span>{{ parseTime(scope.row.totalDeliveryDate, '{y}-{m}-{d}') }}</span>
        </template>
      </el-table-column>
      <el-table-column label="订单金额" align="center" prop="amount"/>
      <el-table-column label="销售备注" align="center" prop="remark"/>
      
      <el-table-column label="操作" align="center" class-name="small-padding fixed-width">
        <template #default="scope">
          <el-button link type="primary" icon="Edit" @click="handleUpdate(scope.row)"
                     v-hasPermi="['mdm:saleOrder:edit']">修改
          </el-button>
          <el-button link type="danger" icon="Delete" @click="handleDelete(scope.row)"
                     v-hasPermi="['mdm:saleOrder:remove']">删除
          </el-button>
          <el-button link type="success" icon="grid" @click="handleScheduling(scope.row)"
                     v-if="scope.row.isScheduled === 'N'"
                     v-hasPermi="['mdm:saleOrder:scheduling']">排产
          </el-button>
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

    <!-- 添加或修改销售订单对话框 -->
    <el-dialog :title="title" v-model="open" width="500px" append-to-body>
      <el-form ref="saleOrderRef" :model="form" :rules="rules" label-width="100px">
        <el-form-item label="下单日期" prop="orderDate">
          <el-date-picker clearable
                          v-model="form.orderDate"
                          type="date"
                          value-format="YYYY-MM-DD"
                          placeholder="请选择下单日期">
          </el-date-picker>
        </el-form-item>
        <el-form-item label="是否加急" prop="isUrgent">
          <el-radio-group v-model="form.isUrgent">
            <el-radio
                v-for="dict in sys_yes_no"
                :key="dict.value"
                :label="dict.value"
            >{{ dict.label }}
            </el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="排产状态" prop="isScheduled">
          <el-radio-group v-model="form.isScheduled">
            <el-radio
                v-for="dict in sys_yes_no"
                :key="dict.value"
                :label="dict.value"
            >{{ dict.label }}
            </el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="客户名称" prop="customerName">
          <el-select v-model="form.customerName" placeholder="请选择客户名称">
            <el-option
                v-for="dict in customer_name"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
            ></el-option>
          </el-select>
        </el-form-item>
        <el-form-item label="规格型号" prop="specificationModel">
          <el-select v-model="form.specificationModel" placeholder="请选择规格型号">
            <el-option
                v-for="dict in specification_model"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
            ></el-option>
          </el-select>
        </el-form-item>
        <el-form-item label="产品类别" prop="productCategory">
          <el-select v-model="form.productCategory" placeholder="请选择产品类别">
            <el-option
                v-for="dict in product_category"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
            ></el-option>
          </el-select>
        </el-form-item>
        <el-form-item label="订单总重量(KG)" prop="totalWeightKg">
          <el-input v-model="form.totalWeightKg" placeholder="请输入订单总重量"/>
        </el-form-item>
        <el-form-item label="总交期" prop="totalDeliveryDate">
          <el-date-picker clearable
                          v-model="form.totalDeliveryDate"
                          type="date"
                          value-format="YYYY-MM-DD"
                          placeholder="请选择总交期">
          </el-date-picker>
        </el-form-item>
        <el-form-item label="订单金额" prop="amount">
          <el-input v-model="form.amount" placeholder="请输入订单金额"/>
        </el-form-item>
        <el-form-item label="销售备注" prop="remark">
          <el-input v-model="form.remark" type="textarea" placeholder="请输入内容"/>
        </el-form-item>
        
      </el-form>
      <template #footer>
        <div class="dialog-footer">
          <el-button type="primary" @click="submitForm">确 定</el-button>
          <el-button @click="cancel">取 消</el-button>
        </div>
      </template>
    </el-dialog>

    <!-- 新增：数据导入对话框 -->
    <el-dialog title="数据导入" v-model="excelOpen" width="400px" append-to-body>
      <el-upload
          ref="uploadRef"
          class="upload-demo"
          :action="uploadExcelUrl"
          :headers="headers"
          :on-success="handleUploadSuccess"
          :on-error="handleUploadError"
          :before-upload="handleBeforeUpload"
          :limit="1"
          :auto-upload="false"
      >
        <template #trigger>
          <el-button type="primary">选择文件</el-button>
        </template>

        <el-button class="ml-3" type="success" @click="submitUpload">
          上传文件
        </el-button>

        <template #tip>
          <div class="el-upload__tip">
            文件格式：xlsx、xls，文件大小：1M以内
          </div>
        </template>
      </el-upload>
    </el-dialog>
  </div>
</template>

<script setup name="SaleOrder">
import {
  listSaleOrder,
  getSaleOrder,
  delSaleOrder,
  addSaleOrder,
  updateSaleOrder
} from "@/api/mdm/saleOrder";

/* 新增:引用 */
import {getToken} from "@/utils/auth.js";

const {proxy} = getCurrentInstance();
const {
  customer_name,
  product_category,
  specification_model,
  sys_yes_no
} = proxy.useDict('customer_name', 'product_category', 'specification_model', 'sys_yes_no');

const saleOrderList = ref([]);
const open = ref(false);
const loading = ref(true);
const showSearch = ref(true);
const ids = ref([]);
const single = ref(true);
const multiple = ref(true);
const total = ref(0);
const title = ref("");

const data = reactive({
  form: {},
  queryParams: {
    pageNum: 1,
    pageSize: 10,
    orderDate: null,
    isUrgent: null,
    isScheduled: null,
    customerName: null,
    specificationModel: null,
    totalWeightKg: null,
    totalDeliveryDate: null,
    amount: null,
    productCategory: null,
    orderByColumn: "id",
    isAsc: "desc"
  },
  rules: {
    orderDate: [
      {required: true, message: "下单日期不能为空", trigger: "blur"}
    ],
    isUrgent: [
      {required: true, message: "是否加急不能为空", trigger: "change"}
    ],
    isScheduled: [
      {required: true, message: "排产状态不能为空", trigger: "change"}
    ],
    customerName: [
      {required: true, message: "客户名称不能为空", trigger: "change"}
    ],
    specificationModel: [
      {required: true, message: "规格型号不能为空", trigger: "change"}
    ],
    totalWeightKg: [
      {required: true, message: "订单总重量不能为空", trigger: "blur"}
    ],
    totalDeliveryDate: [
      {required: true, message: "总交期不能为空", trigger: "blur"}
    ],
    productCategory: [
      {required: true, message: "产品类别不能为空", trigger: "change"}
    ]
  }
});

const {queryParams, form, rules} = toRefs(data);

/** 查询销售订单列表 */
function getList() {
  loading.value = true;
  listSaleOrder(queryParams.value).then(response => {
    saleOrderList.value = response.rows;
    total.value = response.total;
    loading.value = false;
  });
}

// 取消按钮
function cancel() {
  open.value = false;
  reset();
}

// 表单重置
function reset() {
  form.value = {
    id: null,
    orderDate: null,
    isUrgent: null,
    isScheduled: null,
    customerName: null,
    specificationModel: null,
    totalWeightKg: null,
    totalDeliveryDate: null,
    amount: null,
    remark: null,
    createBy: null,
    createTime: null,
    updateBy: null,
    updateTime: null,
    productCategory: null
  };
  proxy.resetForm("saleOrderRef");
}

/** 搜索按钮操作 */
function handleQuery() {
  queryParams.value.pageNum = 1;
  getList();
}

/** 重置按钮操作 */
function resetQuery() {
  proxy.resetForm("queryRef");
  handleQuery();
}

// 多选框选中数据
function handleSelectionChange(selection) {
  ids.value = selection.map(item => item.id);
  single.value = selection.length != 1;
  multiple.value = !selection.length;
}

/** 新增按钮操作 */
function handleAdd() {
  reset();
  open.value = true;
  title.value = "添加销售订单";
}

/** 修改按钮操作 */
function handleUpdate(row) {
  reset();
  const _id = row.id || ids.value
  getSaleOrder(_id).then(response => {
    form.value = response.data;
    open.value = true;
    title.value = "修改销售订单";
  });
}

/** 提交按钮 */
function submitForm() {
  proxy.$refs["saleOrderRef"].validate(valid => {
    if (valid) {
      if (form.value.id != null) {
        updateSaleOrder(form.value).then(response => {
          proxy.$modal.msgSuccess("修改成功");
          open.value = false;
          getList();
        });
      } else {
        addSaleOrder(form.value).then(response => {
          proxy.$modal.msgSuccess("新增成功");
          open.value = false;
          getList();
        });
      }
    }
  });
}

/** 删除按钮操作 */
function handleDelete(row) {
  const _ids = row.id || ids.value;
  proxy.$modal.confirm('是否确认删除销售订单编号为"' + _ids + '"的数据项？').then(function () {
    return delSaleOrder(_ids);
  }).then(() => {
    getList();
    proxy.$modal.msgSuccess("删除成功");
  }).catch(() => {
  });
}

/** 排产按钮操作 */
function handleScheduling(row) {
  proxy.$modal.confirm('是否确认对销售订单编号为"' + row.id + '"进行排产？').then(function () {
    // 在当前窗口的标签页中打开排产页面
    proxy.$router.push({
      path: '/mdm/schedule',
      query: { id: row.id }
    });
    
  }).catch(() => {
  });
}
/** 导出按钮操作 */
function handleExport() {
  proxy.download('mdm/saleOrder/export', {
    ...queryParams.value
  }, `saleOrder_${new Date().getTime()}.xlsx`)
}

/* 新增：打开数据导入对话框 */
const excelOpen = ref(false);

function handleImport() {
  excelOpen.value = true;
}

/* 新增：上传Excel文件 */
const uploadRef = ref({});

function submitUpload() {
  uploadRef.value.submit();
}

/* 新增：上传地址 */
const uploadExcelUrl = ref(import.meta.env.VITE_APP_BASE_API + "/mdm/saleOrder/import");
/* 新增：上传请求头 */
const headers = ref({Authorization: "Bearer " + getToken()});

/* 新增：上传成功回调 */
function handleUploadSuccess(res, file) {
  if (res.code === 200) {
    proxy.$modal.msgSuccess("上传Excel成功");
    excelOpen.value = false;
    getList();
  } else {
    proxy.$modal.msgError(res.msg);
  }
  uploadRef.value.clearFiles();
  proxy.$modal.closeLoading();
}

/* 新增：上传失败回调 */
function handleUploadError() {
  proxy.$modal.msgError("上传Excel失败");
  uploadRef.value.clearFiles();
  proxy.$modal.closeLoading();
}

/* 新增：上传前校验 */
const props = defineProps({
  modelValue: [String, Object, Array],
  // 大小限制(MB)
  fileSize: {
    type: Number,
    default: 1,
  },
  // 文件类型, 例如['xls', 'xlsx']
  fileType: {
    type: Array,
    default: () => ["xls", "xlsx"],
  },
});

/* 新增：上传前loading加载 */
function handleBeforeUpload(file) {
  let isExcel = false;
  if (props.fileType.length) {
    let fileExtension = "";
    if (file.name.lastIndexOf(".") > -1) {
      fileExtension = file.name.slice(file.name.lastIndexOf(".") + 1);
    }
    isExcel = props.fileType.some(type => {
      if (file.type.indexOf(type) > -1) return true;
      if (fileExtension && fileExtension.indexOf(type) > -1) return true;
      return false;
    });
  }
  if (!isExcel) {
    proxy.$modal.msgError(`文件格式不正确，请上传${props.fileType.join("/")}格式文件!`);
    return false;
  }
  if (file.name.includes(',')) {
    proxy.$modal.msgError('文件名不正确，不能包含英文逗号!');
    return false;
  }
  if (props.fileSize) {
    const isLt = file.size / 1024 / 1024 < props.fileSize;
    if (!isLt) {
      proxy.$modal.msgError(`上传Excel大小不能超过 ${props.fileSize} MB!`);
      return false;
    }
  }
  proxy.$modal.loading("正在上传Excel，请稍候...");
}

getList();
</script>