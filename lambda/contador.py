import json
import os
import boto3
from decimal import Decimal
from botocore.exceptions import ClientError

# Inicializa o cliente fora do handler para reaproveitar conexões (Warm Start)
dynamodb = boto3.resource('dynamodb')
table_name = os.environ['TABLE_NAME']
table = dynamodb.Table(table_name)

class DecimalEncoder(json.JSONEncoder):
    def default(self, obj):
        if isinstance(obj, Decimal):
            return int(obj)
        return super(DecimalEncoder, self).default(obj)

def handler(event, context):
    try:
        # 1. Lê o visitorId enviado pelo script.js via POST JSON
        body = {}
        if event.get('body'):
            body = json.loads(event['body']) if isinstance(event['body'], str) else event['body']
        
        visitor_id = body.get('visitorId')

        # 2. Verifica se o visitorId é novo usando gravação condicional no DynamoDB
        is_new_visitor = False
        if visitor_id:
            try:
                table.put_item(
                    Item={'id': f'visitor#{visitor_id}'},
                    ConditionExpression='attribute_not_exists(id)'
                )
                is_new_visitor = True
            except ClientError as e:
                if e.response['Error']['Code'] == 'ConditionalCheckFailedException':
                    is_new_visitor = False
                else:
                    raise e

        # 3. Incremento atômico dos contadores no item principal ('id': 'hits')
        if not visitor_id:
            update_expr = "ADD totalVisits :inc"
            expr_values = {':inc': 1}
        elif is_new_visitor:
            update_expr = "ADD totalVisits :inc, uniqueVisitors :inc"
            expr_values = {':inc': 1}
        else:
            update_expr = "ADD totalVisits :inc, returningVisits :inc"
            expr_values = {':inc': 1}

        response = table.update_item(
            Key={'id': 'hits'},
            UpdateExpression=update_expr,
            ExpressionAttributeValues=expr_values,
            ReturnValues="ALL_NEW"
        )

        attrs = response.get('Attributes', {})

        # 4. Devolve exatamente as 3 chaves que o script.js lê na tela
        return {
            'statusCode': 200,
            'headers': {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Headers': 'Content-Type',
                'Access-Control-Allow-Methods': 'OPTIONS,POST'
            },
            'body': json.dumps({
                'totalVisits': int(attrs.get('totalVisits', 0)),
                'uniqueVisitors': int(attrs.get('uniqueVisitors', 0)),
                'returningVisits': int(attrs.get('returningVisits', 0))
            }, cls=DecimalEncoder)
        }

    except Exception as e:
        print(f"Erro ao processar acesso: {str(e)}")
        return {
            'statusCode': 500,
            'headers': {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            'body': json.dumps({'erro': 'Falha interna ao processar acesso'})
        }