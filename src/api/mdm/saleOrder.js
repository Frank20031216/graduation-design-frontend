import request from '@/utils/request'

// 查询销售订单列表
export function listSaleOrder(query) {
  return request({
    url: '/mdm/saleOrder/list',
    method: 'get',
    params: query
  })
}

// 查询销售订单详细
export function getSaleOrder(id) {
  return request({
    url: '/mdm/saleOrder/' + id,
    method: 'get'
  })
}

// 新增销售订单
export function addSaleOrder(data) {
  return request({
    url: '/mdm/saleOrder',
    method: 'post',
    data: data
  })
}

// 修改销售订单
export function updateSaleOrder(data) {
  return request({
    url: '/mdm/saleOrder',
    method: 'put',
    data: data
  })
}

export function updateSaleOrderScheduleStatus(data) {
  data.isScheduled = "Y";
  return request({
    url: `/mdm/saleOrder`,
    method: 'put',
    data: data
  })
}

// 删除销售订单
export function delSaleOrder(id) {
  return request({
    url: '/mdm/saleOrder/' + id,
    method: 'delete'
  })
}

// 查询拆分任务审核列表
export function querySplitTasksToAudit() {
  return request({
    url: '/mdm/flowable/querySplitTasksToAudit',
    method: 'get'
  })
}

// 确认拆分审核
export function confirmSplit(taskId, auditResult) {
  return request({
    url: '/mdm/flowable/confirmSplit/?taskId=' + taskId + '&auditResult=' + auditResult,
    method: 'post',
  })
}
