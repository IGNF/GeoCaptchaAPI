import { expect } from 'chai';

import onelogs from '../../src/utils/onelogs.js';

function compare_pixel_to_pixel(data1, data2, diff) {
  onelogs.msg('debug', 'function compare_pixel_to_pixel');
  if (diff === undefined) {
    diff = 0;
  }
  expect(data1).to.have.own.property('info').and.not.be.undefined;
  expect(data1.info).to.have.own.property('width');
  expect(data1.info).to.have.own.property('height');
  expect(data1.info).to.have.own.property('channels');

  expect(data2.info)
    .to.have.own.property('width')
    .and.to.equal(data1.info.width).and.not.be.undefined;
  expect(data2.info)
    .to.have.own.property('height')
    .and.to.equal(data1.info.height).and.not.be.undefined;
  expect(data2.info)
    .to.have.own.property('height')
    .and.to.equal(data1.info.height).and.not.be.undefined;
  expect(data2.info)
    .to.have.own.property('channels')
    .and.to.equal(data1.info.channels).and.not.be.undefined;

  const channels = data1.info.channels;
  const width = data1.info.width;
  const height = data1.info.height;
  const length = data1.data.length;

  onelogs.msg(
    'debug',
    `image features : ${channels} channels, [${width}, ${height}], ${length} sized buffer}`,
  );

  for (let col = 0; col < width; col++) {
    for (let row = 0; row < height; row++) {
      const offset = channels * (width * row + col);
      expect(Math.abs(data1.data[offset] - data2.data[offset])).to.be.most(diff)
        .and.not.be.undefined;
      expect(
        Math.abs(data1.data[offset + 1] - data2.data[offset + 1]),
      ).to.be.most(diff).and.not.be.undefined;
      expect(
        Math.abs(data1.data[offset + 2] - data2.data[offset + 2]),
      ).to.be.most(diff).and.not.be.undefined;
    }
  }
}

function mae_pixel_to_pixel(data1, data2) {
  onelogs.msg('debug', 'function mae_pixel_to_pixel');

  expect(data1).to.have.own.property('info').and.not.be.undefined;
  expect(data1.info).to.have.own.property('width');
  expect(data1.info).to.have.own.property('height');
  expect(data1.info).to.have.own.property('channels');

  expect(data2.info)
    .to.have.own.property('width')
    .and.to.equal(data1.info.width).and.not.be.undefined;
  expect(data2.info)
    .to.have.own.property('height')
    .and.to.equal(data1.info.height).and.not.be.undefined;
  expect(data2.info)
    .to.have.own.property('height')
    .and.to.equal(data1.info.height).and.not.be.undefined;
  expect(data2.info)
    .to.have.own.property('channels')
    .and.to.equal(data1.info.channels).and.not.be.undefined;

  const channels = data1.info.channels;
  const width = data1.info.width;
  const height = data1.info.height;
  const length = data1.data.length;

  onelogs.msg(
    'debug',
    `image features : ${channels} channels, [${width}, ${height}], ${length} sized buffer}`,
  );

  // Mean squared error
  const mae = { total: 0 };

  for (let offset = 0; offset < length; offset++) {
    mae.total += Math.abs(
      Number.parseInt(data1.data[offset]) - Number.parseInt(data2.data[offset]),
    );
  }

  mae.mae = mae.total / length;
  mae.nmae = mae.mae / 255;

  return mae;
}

export default { compare_pixel_to_pixel, mae_pixel_to_pixel };
